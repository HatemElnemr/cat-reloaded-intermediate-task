import { Router } from "express";
import { createNotesController } from "../controllers/notes.controller.js";
import type { NotesService } from "../services/notes.service.js";

export function notesRouter(service: NotesService) {
    const router = Router();
    const controller = createNotesController(service);

    router.post("/", controller.create);
    // Express can otherwise handle HEAD with GET, which would consume a note.
    router.head("/:id", (_req, res) => {
        res.set("Allow", "GET, DELETE").status(405).end();
    });
    router.get("/:id", controller.read);
    router.delete("/:id", controller.delete);

    return router;
}
