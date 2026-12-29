import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

export function openDatabase(path = "data/notes.sqlite"): DatabaseSync {
    if (path !== ":memory:") {
        mkdirSync(dirname(path), { recursive: true });
    }

    const db = new DatabaseSync(path);
    db.exec(`
        PRAGMA busy_timeout = 5000;
        CREATE TABLE IF NOT EXISTS notes (
            id TEXT PRIMARY KEY,
            content TEXT NOT NULL,
            expires_at INTEGER NOT NULL,
            burn_after_read INTEGER NOT NULL DEFAULT 0
                CHECK (burn_after_read IN (0, 1))
        );
        CREATE INDEX IF NOT EXISTS notes_expiration ON notes(expires_at);
    `);

    return db;
}
