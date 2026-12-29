import type { Request, Response, NextFunction } from "express";

export function requestLogger(write: (message: string) => void = console.log) {
    return (req: Request, res: Response, next: NextFunction) => {
        const start = performance.now();

        res.once("finish", () => {
            const duration = (performance.now() - start).toFixed(1);
            write(`${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`);
        });

        next();
    };
}
