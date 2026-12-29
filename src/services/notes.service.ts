import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import type { CreateNoteInput } from "../validations/notes.schema.js";

type NoteRow = {
    id: string;
    content: string;
    expires_at: number;
    burn_after_read: number;
};

export class InvalidExpirationError extends Error {}

export class NotesService {
    constructor(
        private readonly db: DatabaseSync,
        private readonly clock: () => number = Date.now
    ) {}

    create(input: CreateNoteInput) {
        const expiresAt = this.clock() + input.expiresInSeconds * 1000;

        if (!Number.isSafeInteger(expiresAt) || expiresAt > 8.64e15) {
            throw new InvalidExpirationError("Expiration is outside the valid date range");
        }

        const id = randomUUID();
        this.db.prepare(`
            INSERT INTO notes (id, content, expires_at, burn_after_read)
            VALUES (?, ?, ?, ?)
        `).run(id, input.content, expiresAt, Number(input.burnAfterRead));

        return { id, expiresAt: new Date(expiresAt).toISOString() };
    }

    read(id: string) {
        // Lock writes until the lookup and possible deletion are both complete.
        // Two requests cannot successfully consume the same burnable note.
        return this.transaction(() => {
            const note = this.db.prepare(
                "SELECT * FROM notes WHERE id = ?"
            ).get(id) as NoteRow | undefined;

            if (!note) return null;

            const now = this.clock();
            if (note.expires_at <= now) {
                this.remove(id);
                return null;
            }

            if (note.burn_after_read) {
                this.remove(id);
            }

            return {
                id: note.id,
                content: note.content,
                remainingSeconds: Math.ceil((note.expires_at - now) / 1000),
            };
        });
    }

    delete(id: string): boolean {
        return this.transaction(() => {
            const now = this.clock();
            const result = this.db.prepare(
                "DELETE FROM notes WHERE id = ? AND expires_at > ?"
            ).run(id, now);

            if (result.changes === 0) {
                // An expired note is already gone from the API's perspective.
                this.db.prepare("DELETE FROM notes WHERE id = ? AND expires_at <= ?")
                    .run(id, now);
            }

            return result.changes === 1;
        });
    }

    cleanupExpired(): number {
        const result = this.db.prepare(
            "DELETE FROM notes WHERE expires_at <= ?"
        ).run(this.clock());

        return Number(result.changes);
    }

    private remove(id: string): void {
        this.db.prepare("DELETE FROM notes WHERE id = ?").run(id);
    }

    private transaction<T>(work: () => T): T {
        this.db.exec("BEGIN IMMEDIATE");
        try {
            const result = work();
            this.db.exec("COMMIT");
            return result;
        } catch (error) {
            this.db.exec("ROLLBACK");
            throw error;
        }
    }
}
