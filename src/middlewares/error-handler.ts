import type { ErrorRequestHandler } from "express";
import { InvalidExpirationError } from "../services/notes.service.js";

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
    if (res.headersSent) {
        next(error);
        return;
    }

    if (error instanceof InvalidExpirationError) {
        res.status(400).json({ error: error.message });
    } else if (error.type === "entity.parse.failed") {
        res.status(400).json({ error: "Invalid JSON body" });
    } else if (error.type === "entity.too.large") {
        res.status(413).json({ error: "Request body is too large" });
    } else if (error.code === "ERR_SQLITE_ERROR" && /busy|locked/i.test(error.message)) {
        res.status(503).json({ error: "Database is busy, try again" });
    } else {
        console.error(error);
        res.status(500).json({ error: "Internal server error" });
    }
};
