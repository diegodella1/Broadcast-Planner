import { encoderReportSchema } from '@/lib/schemas/operations';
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
        const body = encoderReportSchema.parse(await request.json());
        await encoderReport({
            version: body.version,
            state: body.state,
            ...(body.error ? { error: body.error } : {}),
        });

        return NextResponse.json({ ok: true });
    } catch {
        return NextResponse.json({ error: 'Invalid report' }, { status: 400 });
    }
}
