import { z } from 'zod';
const id = z.string().min(1).max(200);
export const libraryActionSchema = z.discriminatedUnion('action', [
    z.object({ id, action: z.literal('delete') }).strict(),
    z.object({ id, action: z.literal('set-fallback') }).strict(),
    z.object({ id, action: z.literal('remove-fallback') }).strict(),
    z
        .object({
            id,
            action: z.literal('edit'),
            title: z.string().trim().min(1).max(200),
            description: z.string().trim().max(2000),
            assetType: z.enum(['video', 'ad', 'promo', 'fallback', 'image', 'music', 'overlay']),
            orientation: z.enum(['auto', 'horizontal', 'vertical']),
            updatedAt: z.string().min(1).max(100),
        })
        .strict(),
]);
export type LibraryAction = z.infer<typeof libraryActionSchema>;
