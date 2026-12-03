import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth/auth';
import { verifyCsrfToken } from '@/lib/auth/csrf';
import { libraryActionSchema } from '@/lib/schemas/library-action';
import { libraryAction } from '@/lib/media/library-actions';
export async function POST(request: Request) {
    try {
        await requireRole(['admin', 'operator']);
        await verifyCsrfToken(request);
    } catch {
        return NextResponse.json(
            { error: 'Authorized operator access and CSRF token required.' },
            { status: 403 },
        );
    }
    const parsed = libraryActionSchema.safeParse(await request.json().catch(() => null));

    if (!parsed.success) {
        return NextResponse.json({ error: 'Invalid library action.' }, { status: 400 });
    }

    try {
        await libraryAction(parsed.data);

        return NextResponse.json({ ok: true });
    } catch (error) {
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Library action failed.' },
            { status: 409 },
        );
    }
}
