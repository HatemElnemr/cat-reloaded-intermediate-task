import express from "express";
import { notesRouter } from "./routes/notes.routes.js";
import { requestLogger } from "./middlewares/logger.js";
import { errorHandler } from "./middlewares/error-handler.js";
import type { NotesService } from "./services/notes.service.js";

export function createApp(
    service: NotesService,
    log?: (message: string) => void
) {
    const app = express();
    app.disable("x-powered-by");
    app.disable("etag");
    app.use(requestLogger(log));
    app.use((_req, res, next) => {
        res.set("Cache-Control", "no-store");
        next();
    });
    app.use(express.json({ limit: "64kb" }));
    app.use("/notes", notesRouter(service));
    app.use((_req, res) => {
        res.status(404).json({ error: "Route not found" });
    });
    app.use(errorHandler);
    return app;
}
