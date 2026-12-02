import { z } from 'zod';
export const assistantSettingsSchema = z
    .object({
        channel: z.enum(['telegram', 'slack']),
        revision: z.string().uuid().nullable(),
        chat: z.string().trim().max(100),
        users: z.array(z.string().trim().min(1).max(100)).max(50),
        team: z.string().trim().max(100),
        token: z.string().trim().max(1024).optional(),
        enabled: z.boolean(),
        authorized: z.boolean(),
        removeToken: z.boolean().optional(),
    })
    .strict();
