import { CheckCircle2, RotateCcw } from 'lucide-react';
import Link from 'next/link';

import { AdminShell } from '@/components/admin/admin-shell';
import { SubmitButton } from '@/components/forms/submit-button';
import { ButtonLink, EmptyState, MetricTile, Notice } from '@/components/ui';
import { StatusPill } from '@/components/ui/status-pill';
import { liveOutputHref } from '@/lib/auth/output-auth';
import { getRunbookState, getScheduleForDate } from '@/lib/data';
import { collectOperatorHealth } from '@/lib/health/health-checks';
import { updateRunbookCheck } from '@/lib/mutations';
import { RUNBOOK_TEMPLATE } from '@/lib/runbook';

import type { RunbookCheckState, RunbookSection } from '@/lib/types';

export default async function OperatorRunbookPage({
    params,
}: {
    params: Promise<{ date: string }>;
}) {
    const { date } = await params;
    const [schedule, healthReport] = await Promise.all([
        getScheduleForDate(date),
        collectOperatorHealth(),
    ]);
    const state = schedule.day ? await getRunbookState(schedule.day.id) : [];
    const stateByKey = new Map(state.map((item) => [`${item.section}:${item.itemKey}`, item]));

    async function saveCheck(formData: FormData) {
        'use server';
        const currentSchedule = await getScheduleForDate(date);

        if (!currentSchedule.day) {
            throw new Error('Program day missing');
        }
        const section = String(formData.get('section')) as RunbookSection;
        const itemKey = String(formData.get('item_key'));
        const checked = formData.get('checked') === 'true';
        const notes = String(formData.get('notes') || '');
        const result = await updateRunbookCheck({
            date,
            programDayId: currentSchedule.day.id,
            section,
            itemKey,
            checked,
            notes,
        });

        if (!result.success) {
            throw new Error(result.error);
        }
    }

    const checkedCount = RUNBOOK_TEMPLATE.reduce(
        (total, section) =>
            total +
            section.items.filter(
                (item) => stateByKey.get(`${section.section}:${item.key}`)?.checked,
            ).length,
        0,
    );
    const totalCount = RUNBOOK_TEMPLATE.reduce((total, section) => total + section.items.length, 0);
    const criticalOpen = RUNBOOK_TEMPLATE.flatMap((section) =>
        section.items
            .filter(
                (item) =>
                    item.critical && !stateByKey.get(`${section.section}:${item.key}`)?.checked,
            )
            .map((item) => item.label),
    );

    return (
        <AdminShell
            title={`Operator runbook · ${date}`}
            description="Persisted per-day checklist and incident notes for live operation."
            actions={
                <>
                    <ButtonLink href={`/admin/schedule/${date}`} variant="secondary">
                        Schedule
                    </ButtonLink>
                    <ButtonLink href="/admin/output" variant="secondary">
                        Broadcast
                    </ButtonLink>
                    <ButtonLink href={liveOutputHref(true)}>Live output</ButtonLink>
                </>
            }
        >
            {healthReport.status !== 'ok' ? (
                <Notice
                    tone={healthReport.status === 'fail' ? 'danger' : 'warn'}
                    title={
                        healthReport.status === 'fail'
                            ? 'Production health failing'
                            : 'Health degraded'
                    }
                >
                    <Link href="/admin/health" className="font-semibold underline">
                        Open Admin Health
                    </Link>{' '}
                    before handoff or live operation.
                </Notice>
            ) : null}
            {!schedule.day ? (
                <EmptyState title="No program day">
                    Create a schedule for {date} before running the operator checklist.
                </EmptyState>
            ) : (
                <>
                    <section className="mb-5 grid gap-3 lg:grid-cols-3">
                        <div className="surface-card flex flex-col justify-between p-4">
                            <p className="eyebrow">Day</p>
                            <p className="mt-2 font-display text-lg font-semibold text-ink">
                                {schedule.day.title ?? date}
                            </p>
                            <div className="mt-2">
                                <StatusPill status={schedule.day.status} />
                            </div>
                        </div>
                        <MetricTile
                            label="Progress"
                            value={`${checkedCount}/${totalCount}`}
                            detail="checks complete"
                            {...(checkedCount === totalCount ? { tone: 'ok' as const } : {})}
                        />
                        <MetricTile
                            label="Critical preflight"
                            value={String(criticalOpen.length)}
                            detail="open items"
                            tone={criticalOpen.length > 0 ? 'warn' : 'ok'}
                        />
                    </section>

                    {criticalOpen.length ? (
                        <Notice tone="warn" title="Critical checks open">
                            {criticalOpen.join(', ')}
                        </Notice>
                    ) : (
                        <Notice tone="ok">Critical preflight checks are complete.</Notice>
                    )}

                    <div className="grid gap-5">
                        {RUNBOOK_TEMPLATE.map((section) => (
                            <section
                                key={section.section}
                                className="surface-panel overflow-hidden"
                            >
                                <div className="border-b border-line bg-panel-soft/70 px-5 py-3.5">
                                    <h2 className="font-display text-base font-semibold text-ink">
                                        {section.title}
                                    </h2>
                                </div>
                                <div className="divide-y divide-line">
                                    {section.items.map((item) => {
                                        const current = stateByKey.get(
                                            `${section.section}:${item.key}`,
                                        );

                                        return (
                                            <RunbookItemForm
                                                key={item.key}
                                                action={saveCheck}
                                                section={section.section}
                                                itemKey={item.key}
                                                label={item.label}
                                                detail={item.detail}
                                                {...(item.critical ? { critical: true } : {})}
                                                {...(current ? { current } : {})}
                                            />
                                        );
                                    })}
                                </div>
                            </section>
                        ))}
                    </div>

                    <p className="mt-5 text-sm text-muted">
                        Need the full operational history?{' '}
                        <Link
                            href="/admin/audit"
                            className="font-semibold text-accent-positive hover:underline"
                        >
                            Review audit trail
                        </Link>
                        .
                    </p>
                </>
            )}
        </AdminShell>
    );
}

function RunbookItemForm({
    action,
    section,
    itemKey,
    label,
    detail,
    critical,
    current,
}: {
    action: (formData: FormData) => Promise<void>;
    section: RunbookSection;
    itemKey: string;
    label: string;
    detail: string;
    critical?: boolean;
    current?: RunbookCheckState;
}) {
    const checked = current?.checked ?? false;

    return (
        <form
            action={action}
            className="grid items-start gap-3 px-5 py-4 lg:grid-cols-[1fr_320px_165px]"
        >
            <input type="hidden" name="section" value={section} />
            <input type="hidden" name="item_key" value={itemKey} />
            <input type="hidden" name="checked" value={checked ? 'false' : 'true'} />
            <div>
                <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-semibold text-ink">{label}</span>
                    {critical ? (
                        <StatusPill status="warn" label="Critical" />
                    ) : null}
                    {checked ? (
                        <StatusPill status="ready" label="Done" />
                    ) : null}
                </div>
                <p className="mt-1 text-xs leading-5 text-muted">{detail}</p>
            </div>
            <label className="grid gap-1 text-[11px] font-semibold text-muted">
                <span className="sr-only">Operator note for {label}</span>
                <textarea
                    name="notes"
                    defaultValue={current?.notes ?? ''}
                    placeholder="Operator note"
                    className="min-h-20 rounded-md border border-line bg-surface px-3 py-2 text-sm font-normal text-ink"
                />
            </label>
            <SubmitButton
                className={checked ? 'btn-secondary' : 'btn-primary'}
                pendingLabel="Saving…"
            >
                {checked ? (
                    <RotateCcw size={14} aria-hidden="true" />
                ) : (
                    <CheckCircle2 size={14} aria-hidden="true" />
                )}
                {checked ? 'Reopen / save' : 'Check / save'}
            </SubmitButton>
        </form>
    );
}
