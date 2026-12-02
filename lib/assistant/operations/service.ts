import { timingSafeEqual } from 'node:crypto';
import { getAtomicDb } from '../../db/client';
import { getScheduleForDate } from '../../data';
import { composeChannelState } from '../../output/channel-state';
import { nextBroadcastDate, operationalNow } from '../../rehearsal/clock';
import { PLAYOUT_TIMEZONE } from '../../helpers/time';
import { intentFor, tomorrowSummary, adSummary, proposalNotice, READ_ONLY_HELP } from './core';
import type { TomorrowPlan } from '../../scheduling/tomorrow';

export type Channel = 'telegram' | 'slack';
export function channelConfig(channel: Channel) {
    const prefix = channel.toUpperCase();

    return {
        enabled: process.env[`${prefix}_ENABLED`] === 'true',
        chat: process.env[`${prefix}_ALLOWED_CHAT`] ?? '',
        users: (process.env[`${prefix}_ALLOWED_USERS`] ?? '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
    };
}
export function assistantAuthorized(request: Request) {
    const expected = process.env.ASSISTANT_CONTROL_TOKEN ?? '';
    const actual = request.headers.get('authorization')?.replace(/^Bearer /, '') ?? '';

    return (
        expected.length >= 32 &&
        Buffer.byteLength(actual) === Buffer.byteLength(expected) &&
        timingSafeEqual(Buffer.from(actual), Buffer.from(expected))
    );
}
export function requireChannel(channel: Channel, chat: string, user?: string) {
    const config = channelConfig(channel);

    if (
        !config.enabled ||
        !config.chat ||
        !config.users.length ||
        chat !== config.chat ||
        (user !== undefined && !config.users.includes(user))
    ) {
        throw new Error('Unauthorized channel');
    }
}
export async function answer(text: string) {
    const intent = intentFor(text);

    if (intent === 'unsupported') {
        return READ_ONLY_HELP;
    }

    try {
        const now = await operationalNow();

        if (intent === 'now') {
            const state = await composeChannelState({
                now,
                previewBlockId: null,
                requestedStartAt: null,
                mediaAccessToken: '',
            });

            if (!state || !('blockId' in state) || !state.blockId) {
                return 'The application is in fallback or has no verified active block. I cannot confirm a scheduled programme is on air.';
            }

            return `App playout at ${now.toISOString()}: ${state.title} (${state.kind}). This reports application state; it does not verify the external receiver.`;
        }
        const bundle = await getScheduleForDate(nextBroadcastDate(now, PLAYOUT_TIMEZONE));

        return intent === 'ads' ? adSummary(bundle) : tomorrowSummary(bundle);
    } catch {
        return 'I cannot verify the application data right now. Check the authenticated panel.';
    }
}
export async function claimDelivery(id: string, channel: Channel) {
    const now = new Date().toISOString();
    const result = await (await getAtomicDb())
        .prepare(
            'INSERT OR IGNORE INTO assistant_deliveries(id,channel,created_at,updated_at) VALUES(?,?,?,?) RETURNING id',
        )
        .bind(id, channel, now, now)
        .first<{ id: string }>();

    return Boolean(result);
}
export async function nextNotice(channel: Channel) {
    const db = await getAtomicDb();
    const proposal = await db
        .prepare(
            "SELECT air_date,version,plan FROM planner_proposals WHERE status='pending' AND expires_at>? AND version=(SELECT version FROM planner_revision WHERE id=1) ORDER BY created_at DESC LIMIT 1",
        )
        .bind(new Date().toISOString())
        .first<{ air_date: string; version: number; plan: string }>();

    if (!proposal) {
        return null;
    }
    const id = `${channel}:proposal:${proposal.air_date}:${proposal.version}`;
    const base = new URL(process.env.APP_BASE_URL ?? '');

    if (base.protocol !== 'https:') {
        throw new Error('Authenticated panel URL required');
    }

    if (!(await claimDelivery(id, channel))) {
        return null;
    }

    return {
        id,
        text: proposalNotice(
            JSON.parse(proposal.plan) as TomorrowPlan,
            `${base.origin}/admin/program`,
        ),
    };
}
export async function recordDelivery(id: string, channel: Channel, success: boolean) {
    await (
        await getAtomicDb()
    )
        .prepare(
            "UPDATE assistant_deliveries SET status=?,updated_at=? WHERE id=? AND channel=? AND status='claimed'",
        )
        .bind(success ? 'sent' : 'failed', new Date().toISOString(), id, channel)
        .run();
}
