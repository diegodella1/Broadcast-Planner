import { directRequestSchema } from '@/lib/schemas/operations';
import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth/auth';
import { verifyCsrfToken } from '@/lib/auth/csrf';
import { directStatus, controlDirect } from '@/lib/output/direct-output';
export async function GET() {
    try {
        await requireRole(['admin', 'operator']);

        return NextResponse.json(await directStatus(), {
            headers: { 'Cache-Control': 'no-store' },
        });
    } catch {
        return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
}
export async function POST(request: Request) {
    try {
        const session = await requireRole(['admin', 'operator']);
        await verifyCsrfToken(request);
        const body = directRequestSchema.parse(await request.json());

        return NextResponse.json(await controlDirect(body, `${session.handle}:${session.role}`));
    } catch {
        return NextResponse.json(
            {
                error: 'Direct output request rejected. Check the approved destination, worker state and feature configuration.',
            },
            { status: 409 },
        );
    }
}
