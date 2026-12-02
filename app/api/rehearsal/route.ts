import { rehearsalRequestSchema } from '@/lib/schemas/operations';
import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth/auth';
import { verifyCsrfToken } from '@/lib/auth/csrf';
import { setRehearsalClock } from '@/lib/rehearsal/clock';
import { resetRehearsal } from '@/lib/rehearsal/fixtures';
export async function POST(request: Request) {
    try {
        const session = await requireRole(['admin', 'operator']);
        await verifyCsrfToken(request);
        const body = rehearsalRequestSchema.parse(await request.json());

        if (body.action === 'reset' || body.action === 'initialize') {
            await resetRehearsal(`${session.handle}:${session.role}`, body.action === 'initialize');
        } else if (body.action === 'clock') {
            await setRehearsalClock(body.iso);
        } else {
            return NextResponse.json({ error: 'Unknown rehearsal action' }, { status: 400 });
        }

        return NextResponse.json({ ok: true });
    } catch (error) {
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Rehearsal failed' },
            { status: 403 },
        );
    }
}
