import { tomorrowRequestSchema } from '@/lib/schemas/operations';
import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth/auth';
import { verifyCsrfToken } from '@/lib/auth/csrf';
import { approveTomorrow, proposeTomorrow } from '@/lib/scheduling/tomorrow-service';
import { nextBroadcastDate, operationalNow } from '@/lib/rehearsal/clock';
import { PLAYOUT_TIMEZONE } from '@/lib/helpers/time';
export const dynamic = 'force-dynamic';
export async function POST(request: Request) {
    try {
        const session = await requireRole(['admin', 'operator']);
        await verifyCsrfToken(request);
        const body = tomorrowRequestSchema.parse(await request.json());
        const actor = `${session.handle}:${session.role}`;

        if (body.action === 'approve' && typeof body.id === 'string') {
            return NextResponse.json(await approveTomorrow(body.id, actor));
        }

        if (body.action !== 'propose') {
            return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
        }

        return NextResponse.json(
            await proposeTomorrow(
                nextBroadcastDate(await operationalNow(), PLAYOUT_TIMEZONE),
                actor,
            ),
        );
    } catch (error) {
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Request failed' },
            { status: 409 },
        );
    }
}
