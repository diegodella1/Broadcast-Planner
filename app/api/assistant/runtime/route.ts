import { NextResponse } from 'next/server';
import { assistantAuthorized } from '@/lib/assistant/operations/service';
import { runtimeSettings } from '@/lib/assistant/operations/settings';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
    const host = (request.headers.get('host') ?? '').split(':')[0];

    if (!['127.0.0.1', 'localhost'].includes(host ?? '') || !assistantAuthorized(request)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        return NextResponse.json(await runtimeSettings(), {
            headers: { 'Cache-Control': 'no-store' },
        });
    } catch {
        return NextResponse.json({ error: 'Runtime configuration unavailable' }, { status: 503 });
    }
}
