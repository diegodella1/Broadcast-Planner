import { randomUUID } from 'node:crypto';
import { getAtomicDb } from '../db/client';
import { requireRehearsal, setRehearsalClock } from './clock';
import { formatTimecode } from '../helpers/time';

export const REHEARSAL_ASSETS = {
    night: '10000000-0000-4000-8000-000000000001',
    morning: '10000000-0000-4000-8000-000000000002',
    ad: '10000000-0000-4000-8000-000000000003',
    fill: '10000000-0000-4000-8000-000000000004',
};
export async function resetRehearsal(actor: string, onlyIfEmpty = false) {
    await requireRehearsal();
    const db = await getAtomicDb();

    if (onlyIfEmpty && (await db.prepare('SELECT id FROM program_days LIMIT 1').first())) {
        return;
    }
    const statements = [
        'DELETE FROM planner_proposals',
        'DELETE FROM program_days',
        'DELETE FROM media_assets',
    ].map((s) => db.prepare(s));
    const now = new Date().toISOString();

    for (const [name, id] of Object.entries(REHEARSAL_ASSETS)) {
        const duration = name === 'ad' ? 60 : name === 'fill' ? 300 : 3600;
        statements.push(
            db
                .prepare(
                    `INSERT INTO media_assets
            (id,title,source_type,media_kind,asset_type,url,storage_bucket,storage_path,duration_seconds,status,playback_kind,metadata_status,playback_readiness_status,lifecycle_state,metadata,created_at,updated_at)
            VALUES(?,?,'uploaded','video',?,?, 'small-media-assets',?,?,'ready','video_file','ready','ready','reviewed',?,?,?)`,
                )
                .bind(
                    id,
                    `Rehearsal ${name.toUpperCase()}`,
                    name === 'ad' ? 'ad' : 'video',
                    `/api/media/assets/${id}`,
                    `rehearsal/${name}.mp4`,
                    duration,
                    JSON.stringify({ content_type: 'video/mp4' }),
                    now,
                    now,
                ),
        );
    }

    for (const [date, dayId] of [
        ['2026-12-10', '20000000-0000-4000-8000-000000000001'],
        ['2026-12-11', '20000000-0000-4000-8000-000000000002'],
    ]) {
        statements.push(
            db
                .prepare(
                    "INSERT INTO program_days(id,air_date,timezone,status,title,created_at,updated_at) VALUES(?,?,'America/Los_Angeles','active','Synthetic rehearsal',?,?)",
                )
                .bind(dayId, date, now, now),
        );
        const add = (
            title: string,
            start: number,
            duration: number,
            assetId: string,
            type = 'video',
        ) =>
            statements.push(
                db
                    .prepare(
                        `INSERT INTO program_blocks(id,program_day_id,title,block_type,category,asset_id,start_time,start_time_seconds,duration_seconds,status,metadata,created_at,updated_at)
            VALUES(?,?,?,?,'broadcast',?,?,?,?,'ready','{}',?,?)`,
                    )
                    .bind(
                        randomUUID(),
                        dayId,
                        title,
                        type,
                        assetId,
                        formatTimecode(start),
                        start,
                        duration,
                        now,
                        now,
                    ),
            );

        // Fixed commitments cover the day, with exactly two five-minute gaps tomorrow.
        for (let hour = 0; hour < 24; hour++) {
            const start = hour * 3600;

            if (date === '2026-12-11' && hour === 0) {
                add('Morning opening', 300, 3300, REHEARSAL_ASSETS.morning);
            } else if (date === '2026-12-11' && hour === 8) {
                add('FIXED AD · 08:00', start, 60, REHEARSAL_ASSETS.ad, 'ad');
                add('Morning after break', start + 360, 3240, REHEARSAL_ASSETS.morning);
            } else {
                add(
                    date === '2026-12-10' ? 'Night program' : 'Morning program',
                    start,
                    3600,
                    date === '2026-12-10' ? REHEARSAL_ASSETS.night : REHEARSAL_ASSETS.morning,
                );
            }
        }
    }
    statements.push(
        db
            .prepare(
                'INSERT INTO audit_log(id,actor,action,entity_type,metadata,created_at) VALUES(?,?,?,?,?,?)',
            )
            .bind(
                randomUUID(),
                actor,
                'rehearsal.reset',
                'rehearsal',
                '{"result":"success","synthetic_only":true}',
                now,
            ),
    );
    await db.batch(statements);
    await setRehearsalClock('2026-12-10T20:00:00.000Z');
}
