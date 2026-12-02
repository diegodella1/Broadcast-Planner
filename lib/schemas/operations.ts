import { z } from 'zod';
export const tomorrowRequestSchema = z.discriminatedUnion('action', [
    z.object({ action: z.literal('propose') }).strict(),
    z.object({ action: z.literal('approve'), id: z.string().uuid() }).strict(),
]);
export const rehearsalRequestSchema = z.discriminatedUnion('action', [
    z.object({ action: z.literal('reset') }).strict(),
    z.object({ action: z.literal('initialize') }).strict(),
    z.object({ action: z.literal('clock'), iso: z.string().datetime() }).strict(),
]);
export const directRequestSchema = z.discriminatedUnion('action', [
    z
        .object({
            action: z.literal('configure'),
            endpoint: z.string().max(2048),
            key: z.string().min(1).max(512),
        })
        .strict(),
    z.object({ action: z.literal('start') }).strict(),
    z.object({ action: z.literal('stop') }).strict(),
]);
export const encoderReportSchema = z
    .object({
        version: z.number().int().nonnegative(),
        state: z.enum(['stopped', 'connecting', 'streaming', 'retrying']),
        error: z.enum(['CAPTURE_FAILED', 'ENCODER_EXIT', 'CONTROL_UNAVAILABLE']).nullish(),
    })
    .strict();
const channel = {
    channel: z.enum(['telegram', 'slack']),
    chat: z.string().min(1).max(100),
    revision: z.string().uuid(),
};
export const assistantRequestSchema = z.discriminatedUnion('action', [
    z.object({ ...channel, action: z.literal('notice') }).strict(),
    z
        .object({
            ...channel,
            action: z.literal('receipt'),
            id: z.string().max(300),
            success: z.boolean(),
        })
        .strict(),
    z
        .object({
            ...channel,
            action: z.literal('query'),
            text: z.string().min(1).max(1000),
            user: z.string().max(100),
            eventId: z.string().min(1).max(100),
        })
        .strict(),
]);
