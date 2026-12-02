import { z } from 'zod';
export const libraryActionSchema = z
    .object({
        id: z.string().min(1).max(200),
        action: z.enum(['delete', 'set-fallback', 'remove-fallback']),
    })
    .strict();
