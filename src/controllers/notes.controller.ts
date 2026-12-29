import type { Request, Response } from "express";
import { NotesService } from "../services/notes.service.js";
import { createNoteSchema } from "../validations/notes.schema.js";

export function createNotesController(service: NotesService) {
    return {
        create(req: Request, res: Response) {
            const result = createNoteSchema.safeParse(req.body);

            if (!result.success) {
                return res.status(400).json({
                    error: "Invalid note",
                    details: result.error.issues.map((issue) => ({
                        field: issue.path.join(".") || "body",
                        message: issue.message,
                    })),
                });
            }

            const note = service.create(result.data);
            return res.status(201).json(note);
        },

        read(req: Request<{ id: string }>, res: Response) {
            // A successful response could consume a note; never cache it.
            const note = service.read(req.params.id);

            if (!note) {
                return res.status(404).json({ error: "Note not found or expired" });
            }
            return res.json(note);
        },

        delete(req: Request<{ id: string }>, res: Response) {
            if (!service.delete(req.params.id)) {
                return res.status(404).json({ error: "Note not found or expired" });
            }
            return res.status(204).end();
        },
    };
}
