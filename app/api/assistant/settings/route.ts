import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth/auth';
import { verifyCsrfToken } from '@/lib/auth/csrf';
import { assistantSettingsSchema } from '@/lib/schemas/assistant-settings';
import { allChannelSettings, saveChannelSettings } from '@/lib/assistant/operations/settings';
export const dynamic = 'force-dynamic';
export async function GET() {
    try {
        await requireRole(['admin']);

        return NextResponse.json(await allChannelSettings(), {
            headers: { 'Cache-Control': 'no-store' },
        });
    } catch {
        return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }
}
export async function POST(request: Request) {
    try {
        const session = await requireRole(['admin']);
        await verifyCsrfToken(request);
        const input = assistantSettingsSchema.parse(await request.json());

        return NextResponse.json(
            await saveChannelSettings(input, `${session.handle}:${session.role}`),
            { headers: { 'Cache-Control': 'no-store' } },
        );
    } catch {
        return NextResponse.json(
            {
                error: 'Configuration rejected. Check required fields, private-destination authorization and reload if another admin changed it.',
            },
            { status: 409 },
        );
    }
}
