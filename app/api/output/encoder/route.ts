import { NextResponse } from 'next/server';
import { encoderAuthorized, encoderConfiguration, encoderReport } from '@/lib/output/direct-output';
export async function GET(request: Request) {
    if (!encoderAuthorized(request)) {
        return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    return NextResponse.json(await encoderConfiguration(), {
        headers: { 'Cache-Control': 'no-store' },
    });
}
export async function POST(request: Request) {
    if (!encoderAuthorized(request)) {
        return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    try {
        await encoderReport(await request.json());

        return NextResponse.json({ ok: true });
    } catch {
        return NextResponse.json({ error: 'Invalid report' }, { status: 400 });
    }
}
