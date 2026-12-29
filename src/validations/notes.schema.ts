import { z } from "zod";

export const createNoteSchema = z.object({
    content: z.string().refine(
        (value) => value.trim().length > 0,
        "Content cannot be empty"
    ),
    expiresInSeconds: z.number().int().positive(),
    burnAfterRead: z.boolean().default(false),
}).strict();

export type CreateNoteInput = z.infer<typeof createNoteSchema>;
