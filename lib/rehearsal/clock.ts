import { getAtomicDb } from '../db/client';

export async function requireRehearsal() {
    if (process.env.REHEARSAL_MODE !== 'true' || !process.env.REHEARSAL_INSTANCE_ID) {
        throw new Error('Rehearsal is disabled');
    }
    const db = await getAtomicDb();
    const row = await db
        .prepare('SELECT * FROM rehearsal_instance WHERE id = ?')
        .bind(process.env.REHEARSAL_INSTANCE_ID)
        .first<{ id: string; clock_iso: string; clock_real: string }>();

    if (!row) {
        throw new Error('Rehearsal isolation marker does not match this database');
    }

    return row;
}

export async function operationalNow(): Promise<Date> {
    if (process.env.REHEARSAL_MODE !== 'true') {
        return new Date();
    }
    const clock = await requireRehearsal();

    return new Date(Date.parse(clock.clock_iso) + Date.now() - Date.parse(clock.clock_real));
}

export async function setRehearsalClock(iso: string) {
    const instance = await requireRehearsal();

    if (
        ![
            '2026-12-10T20:00:00.000Z',
            '2026-12-11T07:55:00.000Z',
            '2026-12-11T08:05:00.000Z',
            '2026-12-11T07:59:55.000Z',
        ].includes(iso)
    ) {
        throw new Error('Choose a rehearsal checkpoint');
    }
    const db = await getAtomicDb();
    await db
        .prepare('UPDATE rehearsal_instance SET clock_iso = ?, clock_real = ? WHERE id = ?')
        .bind(iso, new Date().toISOString(), instance.id)
        .run();
}

export function nextBroadcastDate(now: Date, timezone: string): string {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(now);
    const next = new Date(`${parts}T12:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);

    return next.toISOString().slice(0, 10);
}
