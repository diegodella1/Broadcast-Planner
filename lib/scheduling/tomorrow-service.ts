import { randomUUID } from 'node:crypto';
import { getAtomicDb } from '../db/client';
import { getScheduleForDate } from '../data';
import { getMediaBucket } from '../storage/r2';
import { inspectPublicMedia } from '../media/public-metadata';
import { rankCandidates, type Ranking } from '../assistant/provider';
import { formatTimecode } from '../helpers/time';
import { buildTomorrowPlan, candidateReason, type TomorrowPlan } from './tomorrow';
import type { MediaAsset } from '../types';

type ProposalRow = {
    id: string;
    air_date: string;
    version: number;
    plan: string;
    ranking: string;
    status: string;
    expires_at: string;
};
export function requireTomorrowEnabled() {
    if (process.env.PLANNER_TOMORROW_ENABLED !== 'true') {
        throw new Error('Prepare Tomorrow is disabled');
    }
}
async function revision() {
    const db = await getAtomicDb();
    const row = await db
        .prepare('SELECT version FROM planner_revision WHERE id=1')
        .first<{ version: number }>();

    if (!row) {
        throw new Error('Planner migration is required');
    }

    return row.version;
}
async function available(asset: MediaAsset) {
    try {
        if (asset.storagePath) {
            return Boolean(await (await getMediaBucket()).head(asset.storagePath));
        }
        const metadata = await inspectPublicMedia(asset.url!);

        return (
            metadata.playbackKind === 'video_file' &&
            metadata.durationSeconds === asset.durationSeconds
        );
    } catch {
        return false;
    }
}
export async function proposeTomorrow(date: string, actor: string) {
    requireTomorrowEnabled();
    const version = await revision();
    const bundle = await getScheduleForDate(date);

    if (!bundle.day) {
        throw new Error('Create the broadcast day before proposing');
    }
    const candidates = bundle.mediaAssets.filter((a) => !candidateReason(a));
    // Bound work and probe sequentially to avoid exhausting media/host resources.
    const verified: MediaAsset[] = [];

    for (const asset of candidates.slice(0, 80)) {
        if (await available(asset)) {
            verified.push(asset);
        }
    }
    const ranking = await rankCandidates(verified.map(({ id, title }) => ({ id, title })));
    const plan = buildTomorrowPlan({ ...bundle, mediaAssets: verified }, ranking.ids);

    if ((await revision()) !== version) {
        throw new Error('Schedule or library changed. Recalculate.');
    }
    const id = randomUUID();
    const db = await getAtomicDb();
    await db
        .prepare(
            'INSERT INTO planner_proposals(id,air_date,version,plan,ranking,created_by,created_at,expires_at) VALUES(?,?,?,?,?,?,?,?)',
        )
        .bind(
            id,
            date,
            version,
            JSON.stringify(plan),
            JSON.stringify(ranking),
            actor,
            new Date().toISOString(),
            new Date(Date.now() + 15 * 60000).toISOString(),
        )
        .run();

    return { id, plan, ranking, status: 'pending' };
}
export async function readProposal(id: string) {
    const db = await getAtomicDb();
    const row = await db
        .prepare('SELECT * FROM planner_proposals WHERE id=?')
        .bind(id)
        .first<ProposalRow>();

    if (!row) {
        throw new Error('Proposal not found');
    }

    return {
        row,
        plan: JSON.parse(row.plan) as TomorrowPlan,
        ranking: JSON.parse(row.ranking) as Ranking,
    };
}
export async function approveTomorrow(id: string, actor: string) {
    requireTomorrowEnabled();
    const { row, plan } = await readProposal(id);

    if (row.status !== 'pending' || Date.parse(row.expires_at) <= Date.now()) {
        throw new Error('Proposal expired or already applied. Recalculate.');
    }

    if ((await revision()) !== row.version) {
        throw new Error('Schedule or library changed. Recalculate.');
    }

    if (plan.conflicts.length || !plan.additions.length) {
        throw new Error('No conflict-free additions to approve');
    }
    const bundle = await getScheduleForDate(row.air_date);

    for (const id of new Set(plan.additions.map((a) => a.assetId))) {
        const asset = bundle.mediaAssets.find((a) => a.id === id);

        if (!asset || candidateReason(asset) || !(await available(asset))) {
            throw new Error('Candidate no longer available. Recalculate.');
        }
    }
    const recalculated = buildTomorrowPlan(
        bundle,
        plan.additions.map((a) => a.assetId),
    );

    // Independently validate every proposed interval against all commitments.
    for (const addition of plan.additions) {
        const end = addition.startTimeSeconds + addition.durationSeconds;

        if (!recalculated.gaps.some((g) => addition.startTimeSeconds >= g.start && end <= g.end)) {
            throw new Error('Schedule changed. Recalculate.');
        }
    }
    const db = await getAtomicDb();
    const now = new Date().toISOString();
    const auditId = randomUUID();
    const statements = [
        db
            .prepare(
                `INSERT INTO planner_assertion(id,valid) VALUES(?, CASE WHEN
        (SELECT version FROM planner_revision WHERE id=1)=? AND
        (SELECT status FROM planner_proposals WHERE id=?)='pending' THEN 1 ELSE 0 END)`,
            )
            .bind(auditId, row.version, id),
    ];
    const inserted = plan.additions.map((a) => ({ ...a, id: randomUUID() }));

    for (const a of inserted) {
        statements.push(
            db
                .prepare(
                    `INSERT INTO program_blocks
        (id,program_day_id,title,block_type,category,asset_id,start_time,start_time_seconds,duration_seconds,status,hide_overlays,metadata,created_at,updated_at)
        VALUES(?,?,?,'video','broadcast',?,?,?,?,'ready',0,?,?,?)`,
                )
                .bind(
                    a.id,
                    bundle.day!.id,
                    a.title,
                    a.assetId,
                    formatTimecode(a.startTimeSeconds),
                    a.startTimeSeconds,
                    a.durationSeconds,
                    JSON.stringify({ proposal_id: id }),
                    now,
                    now,
                ),
        );
    }
    statements.push(
        db
            .prepare(
                "UPDATE planner_proposals SET status='approved', approved_by=?, approved_at=? WHERE id=?",
            )
            .bind(actor, now, id),
    );
    statements.push(
        db
            .prepare(
                'INSERT INTO audit_log(id,actor,action,entity_type,entity_id,metadata,created_at) VALUES(?,?,?,?,?,?,?)',
            )
            .bind(
                auditId,
                actor,
                'program_day.tomorrow_approved',
                'program_days',
                bundle.day!.id,
                JSON.stringify({
                    result: 'success',
                    proposal_id: id,
                    previous: plan.before,
                    added: inserted,
                    fixed_blocks_unchanged: true,
                }),
                now,
            ),
    );
    statements.push(db.prepare('DELETE FROM planner_assertion WHERE id=?').bind(auditId));

    try {
        await db.batch(statements);
    } catch {
        throw new Error(
            'Atomic approval failed or schedule changed. Recalculate; no partial plan was applied.',
        );
    }

    return { added: inserted.length, actor, proposalId: id };
}
