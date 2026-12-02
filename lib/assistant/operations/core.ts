import { formatTimecode } from '../../helpers/time';
import { scheduleWindows, type TomorrowPlan } from '../../scheduling/tomorrow';
import type { ScheduleBundle } from '../../types';

export type Intent = 'now' | 'tomorrow' | 'ads' | 'unsupported';
export function intentFor(text: string): Intent {
    const value = text
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();

    if (/approve|start|stop|edit|delete|aproba|inicia|deten|cambia|borra|activa/.test(value)) {
        return 'unsupported';
    }

    if (/tanda|advert|\bads?\b/.test(value)) {
        return 'ads';
    }

    if (/tomorrow|manana/.test(value)) {
        return 'tomorrow';
    }

    if (/\bnow\b|ahora/.test(value)) {
        return 'now';
    }

    return 'unsupported';
}
export function tomorrowSummary(bundle: ScheduleBundle) {
    if (!bundle.day) {
        return 'Tomorrow has no broadcast day. I cannot verify a complete schedule.';
    }
    const windows = scheduleWindows(bundle.blocks);

    return `${bundle.day.airDate}: ${windows.gaps.length} gaps (${windows.gaps.map((g) => `${formatTimecode(g.start)}–${formatTimecode(g.end)}`).join(', ') || 'none'}); ${windows.conflicts.length} conflicts. Media availability must be checked in Program before approval.`;
}
export function adSummary(bundle: ScheduleBundle) {
    if (!bundle.day) {
        return 'No broadcast day found; I cannot verify ad times.';
    }
    const ads = bundle.blocks.filter((b) => b.blockType === 'ad' && b.status !== 'archived');

    return `${bundle.day.airDate} (${bundle.day.timezone}): ${ads.map((b) => `${b.title} at ${formatTimecode(b.startTimeSeconds)}`).join('; ') || 'no ad commitments found'}.`;
}
export function proposalNotice(plan: TomorrowPlan, panel: string) {
    const ads = plan.before.filter((b) => b.blockType === 'ad' && b.status !== 'archived');

    return `Tomorrow proposal ${plan.date}: ${plan.gaps.length} gaps; ${plan.additions.length} proposed additions; ${plan.pending.length} gaps still pending; ${plan.conflicts.length} conflicts. Fixed ad commitments unchanged: ${ads.map((b) => `${b.title} ${formatTimecode(b.startTimeSeconds)}`).join('; ') || 'none'}. Operator review required: ${panel}`;
}
export const READ_ONLY_HELP =
    'Read-only assistant: ask what is on now, what is missing tomorrow, or tomorrow’s ad times. Approvals, edits and output controls require the authenticated panel.';
