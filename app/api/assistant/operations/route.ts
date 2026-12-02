import { assistantRequestSchema } from '@/lib/schemas/operations';
import { NextResponse } from 'next/server';
import {
    assistantAuthorized,
    requireChannel,
    answer,
    nextNotice,
    recordDelivery,
    claimDelivery,
} from '@/lib/assistant/operations/service';
export const dynamic = 'force-dynamic';
export async function POST(request: Request) {
    if (!assistantAuthorized(request)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const body = assistantRequestSchema.parse(await request.json());

        if (!['telegram', 'slack'].includes(body.channel) || typeof body.chat !== 'string') {
            throw new Error('Invalid channel');
        }
        await requireChannel(
            body.channel,
            body.chat,
            body.action === 'query' ? String(body.user ?? '') : undefined,
            body.revision,
        );

        if (body.action === 'notice') {
            return NextResponse.json(await nextNotice(body.channel));
        }

        if (body.action === 'receipt' && typeof body.id === 'string') {
            await recordDelivery(body.id, body.channel, body.success === true);

            return NextResponse.json({ ok: true });
        }

        if (
            body.action === 'query' &&
            typeof body.text === 'string' &&
            body.text.length <= 1000 &&
            typeof body.eventId === 'string' &&
            body.eventId.length <= 100
        ) {
            const id = `${body.channel}:query:${body.chat}:${body.eventId}`;

            if (!(await claimDelivery(id, body.channel))) {
                return NextResponse.json(null);
            }

            return NextResponse.json({ id, text: await answer(body.text) });
        }

        return NextResponse.json({ error: 'Read-only operation required' }, { status: 400 });
    } catch {
        return NextResponse.json(
            { error: 'Assistant unavailable or unauthorized' },
            { status: 403 },
        );
    }
}
