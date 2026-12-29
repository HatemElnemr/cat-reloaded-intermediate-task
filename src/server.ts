import { openDatabase } from "./database/database.js";
import { NotesService } from "./services/notes.service.js";
import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
}

const db = openDatabase(process.env.DATABASE_PATH ?? "data/notes.sqlite");
const service = new NotesService(db);

// Expired notes cannot be read even between cleanup runs.
service.cleanupExpired();
const cleanup = setInterval(() => {
    try {
        service.cleanupExpired();
    } catch (error) {
        console.error("Could not clean expired notes:", error);
    }
}, 30_000);
cleanup.unref();

const server = createApp(service).listen(port, () => {
    console.log(`Notes API listening on http://localhost:${port}`);
});

function shutdown() {
    clearInterval(cleanup);
    server.close(() => {
        db.close();
        process.exitCode = 0;
    });
}
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
