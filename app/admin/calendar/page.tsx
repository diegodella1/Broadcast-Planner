import { getTranslations as getUiTranslations } from 'next-intl/server';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { AdminShell } from '@/components/admin/admin-shell';
import { SubmitButton } from '@/components/forms/submit-button';
import { ButtonLink, EmptyState, Field, FormHeader, MetricTile } from '@/components/ui';
import { StatusPill } from '@/components/ui/localized-status-pill';
import { getDays, getProgrammedSecondsByDate, getSchedulesForDateRange } from '@/lib/data';
import { DAY_TEMPLATES } from '@/lib/scheduling/day-templates';
import { createProgramDayFromTemplate, ensureProgramDay } from '@/lib/mutations';
import { analyzeSchedule } from '@/lib/scheduling/schedule-health';
import { isoDateInTimezone, PLAYOUT_TIMEZONE } from '@/lib/helpers/time';

export const dynamic = 'force-dynamic';

export default async function CalendarPage({
    searchParams,
}: {
    searchParams: Promise<{ month?: string; setup?: string }>;
}) {
    const uiText = await getUiTranslations('workspaceCopy');

    const params = await searchParams;
    const days = await getDays();
    const today = isoDateInTimezone(new Date(), PLAYOUT_TIMEZONE);
    const selectedMonth = parseMonth(params.month ?? today.slice(0, 7));
    const monthDays = buildMonthGrid(selectedMonth.year, selectedMonth.month);
    const selectedMonthKey = monthKey(selectedMonth.year, selectedMonth.month);
    const daysInMonth = days.filter((day) => day.airDate.startsWith(selectedMonthKey));
    const programmedSecondsByDate = await getProgrammedSecondsByDate(daysInMonth);
    const monthRange = monthDateRange(selectedMonth.year, selectedMonth.month);
    const monthSchedulesByDate = await getSchedulesForDateRange(monthRange.start, monthRange.end);
    const healthByDate = new Map(
        daysInMonth.map((day) => {
            const schedule = monthSchedulesByDate.get(day.airDate);

            return [day.airDate, schedule ? analyzeSchedule(schedule) : null] as const;
        }),
    );
    const coverage = new Map(
        daysInMonth.map((day) => {
            const programmedSeconds = programmedSecondsByDate.get(day.airDate) ?? 0;

            return [day.airDate, Math.min(100, Math.round((programmedSeconds / 86400) * 100))];
        }),
    );
    const dayByDate = new Map(days.map((day) => [day.airDate, day]));
    const previousMonth = addMonths(selectedMonth.year, selectedMonth.month, -1);
    const nextMonth = addMonths(selectedMonth.year, selectedMonth.month, 1);
    const activeDays = days.filter((day) => day.status === 'active').length;
    const completeDays = daysInMonth.filter(
        (day) => (coverage.get(day.airDate) ?? 0) >= 100,
    ).length;
    const riskyDays = daysInMonth.filter((day) => {
        const health = healthByDate.get(day.airDate);

        return health && (health.criticalCount > 0 || health.warnCount > 0);
    }).length;

    async function createDay(formData: FormData) {
        'use server';
        const result = await ensureProgramDay(String(formData.get('date')));

        if (!result.success) {
            throw new Error(result.error);
        }
    }

    async function setupDayFromTemplate(formData: FormData) {
        'use server';
        const date = String(formData.get('date'));
        const result = await createProgramDayFromTemplate({
            date,
            templateId: String(formData.get('template_id')),
            startTime: String(formData.get('start_time') || '00:00:00'),
        });

        if (!result.success) {
            throw new Error(result.error);
        }
        redirect(`/admin/schedule/${date}?setup=1`);
    }

    return (
        <AdminShell
            title={uiText('programming_calendar')}
            description={uiText(
                'choose_a_broadcast_day_inspect_24_hour_coverage_and_open_the_rundown_planner',
            )}
            actions={
                <ButtonLink href={`/admin/schedule/${today}`}>
                    {uiText('open_today')}
                    {today})
                </ButtonLink>
            }
        >
            {/* 4 balanced KPI tiles — no orphan 5th tile */}
            <section className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <MetricTile
                    label={uiText('month_days')}
                    value={String(daysInMonth.length)}
                    detail={uiText('created_this_month')}
                />
                <MetricTile
                    label={uiText('complete')}
                    value={String(completeDays)}
                    detail={uiText('100_programmed')}
                    tone="ok"
                />
                <MetricTile
                    label={uiText('needs_attention')}
                    value={String(riskyDays)}
                    detail={uiText('warnings_or_critical')}
                    tone={riskyDays ? 'warn' : 'ok'}
                />
                <MetricTile
                    label={uiText('active_days')}
                    value={String(activeDays)}
                    detail={`Playout TZ: ${PLAYOUT_TIMEZONE}`}
                    tone={activeDays ? 'info' : 'neutral'}
                />
            </section>

            <section className="surface-panel mb-5 overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-panel-soft px-4 py-3">
                    <div>
                        <h2 className="font-display text-base font-semibold text-ink">
                            {uiText('broadcast_month')}
                        </h2>
                        <p className="mt-0.5 text-xs text-muted">
                            {uiText(
                                'coverage_publish_status_and_schedule_risk_for_each_day_click_any_date_to_open_or_set_',
                            )}
                        </p>
                    </div>
                    <div className="inline-flex items-center rounded-md border border-line bg-surface p-0.5">
                        <Link
                            className="inline-flex h-8 items-center gap-1 rounded px-2.5 text-xs font-semibold text-muted hover:bg-surface-high hover:text-ink"
                            href={`/admin/calendar?month=${monthKey(previousMonth.year, previousMonth.month)}`}
                        >
                            <ChevronLeft size={14} aria-hidden="true" />
                            {uiText('prev')}
                        </Link>
                        <span className="px-3 font-display text-sm font-semibold text-ink">
                            {monthLabel(selectedMonth.year, selectedMonth.month)}
                        </span>
                        <Link
                            className="inline-flex h-8 items-center gap-1 rounded px-2.5 text-xs font-semibold text-muted hover:bg-surface-high hover:text-ink"
                            href={`/admin/calendar?month=${monthKey(nextMonth.year, nextMonth.month)}`}
                        >
                            {uiText('next')}
                            <ChevronRight size={14} aria-hidden="true" />
                        </Link>
                    </div>
                </div>

                <div className="grid grid-cols-7 border-b border-line bg-panel-soft/60 text-center technical-label text-[10px] text-muted">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((label) => (
                        <div key={label} className="px-2 py-2">
                            {label}
                        </div>
                    ))}
                </div>

                <div className="grid grid-cols-7">
                    {monthDays.map((date) => {
                        const day = dayByDate.get(date);
                        const percent = coverage.get(date) ?? 0;
                        const health = healthByDate.get(date);
                        const inMonth = date.startsWith(
                            monthKey(selectedMonth.year, selectedMonth.month),
                        );
                        const isToday = date === today;
                        const dayTone = !day
                            ? 'Set up'
                            : health?.criticalCount
                              ? `${health.criticalCount} critical`
                              : health?.warnCount
                                ? `${health.warnCount} warning`
                                : percent >= 100
                                  ? 'Ready'
                                  : 'In progress';

                        return (
                            <Link
                                key={date}
                                href={
                                    day
                                        ? `/admin/schedule/${date}`
                                        : `/admin/schedule/${date}?setup=1`
                                }
                                className={[
                                    'group flex min-h-28 flex-col justify-between border-b border-r border-line p-2.5 text-sm transition-colors hover:bg-surface-high',
                                    inMonth ? 'bg-surface' : 'bg-panel-soft/45 text-muted',
                                    isToday
                                        ? 'ring-2 ring-inset ring-accent-positive bg-surface-selected-positive/35'
                                        : '',
                                ].join(' ')}
                            >
                                <div className="flex items-start justify-between gap-1.5">
                                    <span className="inline-flex items-center gap-1.5 font-technical text-xs font-semibold">
                                        <span className={isToday ? 'text-info-strong' : 'text-ink'}>
                                            {Number(date.slice(8, 10))}
                                        </span>
                                        {isToday ? (
                                            <span className="rounded bg-accent-positive px-1 py-0.5 text-[9px] font-bold text-panel">
                                                {uiText('today')}
                                            </span>
                                        ) : null}
                                    </span>
                                    {day ? (
                                        <StatusPill status={day.status} />
                                    ) : (
                                        <span className="hidden items-center gap-0.5 text-[10px] font-semibold text-accent-positive group-hover:inline-flex">
                                            <Plus size={11} aria-hidden="true" />
                                            {uiText('setup')}
                                        </span>
                                    )}
                                </div>

                                <div className="mt-4">
                                    <div className="h-1.5 overflow-hidden rounded-full bg-panel">
                                        <div
                                            className={
                                                percent >= 100
                                                    ? 'h-full bg-success'
                                                    : percent > 0
                                                      ? 'h-full bg-accent-positive'
                                                      : 'h-full bg-transparent'
                                            }
                                            style={{
                                                width: `${Math.max(percent, percent > 0 ? 4 : 0)}%`,
                                            }}
                                        />
                                    </div>
                                    <div className="mt-1.5 flex items-center justify-between gap-1 text-[11px]">
                                        <span className="font-technical font-semibold text-ink/85">
                                            {percent}%
                                        </span>
                                        <span
                                            className={[
                                                'truncate font-semibold',
                                                health?.criticalCount
                                                    ? 'text-danger-strong'
                                                    : health?.warnCount
                                                      ? 'text-warn-strong'
                                                      : day
                                                        ? 'text-muted'
                                                        : 'text-subtle',
                                            ].join(' ')}
                                        >
                                            {dayTone}
                                        </span>
                                    </div>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            </section>

            {params.setup ? (
                <section className="surface-panel mb-5 p-4">
                    <FormHeader
                        title={`Set up ${params.setup}`}
                        detail={uiText(
                            'choose_a_built_in_clock_template_the_day_opens_with_draft_blocks_ready_to_fill',
                        )}
                    />
                    <form
                        action={setupDayFromTemplate}
                        className="mt-4 grid gap-3 lg:grid-cols-[160px_minmax(0,1fr)_170px_auto]"
                    >
                        <input type="hidden" name="date" value={params.setup} />
                        <Field label={uiText('clock_start_24_h')}>
                            <input
                                name="start_time"
                                defaultValue="00:00:00"
                                required
                                placeholder="13:30:00"
                                className="px-3 py-2 font-technical text-sm font-normal"
                            />
                        </Field>
                        <Field label={uiText('template')}>
                            <select
                                name="template_id"
                                defaultValue={DAY_TEMPLATES[0]?.id}
                                className="px-3 py-2 text-sm font-normal"
                            >
                                {DAY_TEMPLATES.map((template) => (
                                    <option key={template.id} value={template.id}>
                                        {template.name} — {template.description}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <div className="rounded-md border border-line bg-panel-soft px-3 py-2 text-xs">
                            <p className="technical-label text-[10px] text-muted">
                                {uiText('preset_slots')}
                            </p>
                            <p className="mt-1 font-technical text-sm font-semibold text-ink">
                                {DAY_TEMPLATES[0]?.slots.length ?? 0} {uiText('blocks')}
                            </p>
                        </div>
                        <SubmitButton
                            className="btn-primary self-end"
                            pendingLabel={uiText('creating')}
                        >
                            {uiText('create_day')}
                        </SubmitButton>
                    </form>
                </section>
            ) : null}

            <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
                <div className="surface-panel overflow-hidden">
                    <div className="border-b border-line bg-panel-soft px-4 py-3">
                        <h2 className="font-display text-base font-semibold text-ink">
                            {uiText('created_days_this_month')}
                        </h2>
                        <p className="mt-0.5 text-xs text-muted">
                            {uiText('fast_access_to_scheduled_days_in')}{' '}
                            {monthLabel(selectedMonth.year, selectedMonth.month)}.
                        </p>
                    </div>
                    <div className="divide-y divide-line">
                        {daysInMonth.map((day) => {
                            const percent = coverage.get(day.airDate) ?? 0;
                            const health = healthByDate.get(day.airDate);

                            return (
                                <Link
                                    key={day.id}
                                    href={`/admin/schedule/${day.airDate}`}
                                    className="grid gap-3 px-4 py-3 text-sm transition-colors hover:bg-surface-high md:grid-cols-[120px_minmax(0,1fr)_100px_110px_110px] md:items-center"
                                >
                                    <span className="font-technical text-xs font-semibold text-ink">
                                        {day.airDate}
                                    </span>
                                    <span className="min-w-0">
                                        <span className="block truncate font-semibold text-ink">
                                            {day.title ?? 'Programming day'}
                                        </span>
                                        <span className="block truncate font-technical text-[11px] text-muted">
                                            {day.timezone}
                                        </span>
                                    </span>
                                    <StatusPill status={day.status} />
                                    <span className="font-technical text-xs font-semibold text-ink">
                                        {percent}
                                        {uiText('loaded')}
                                    </span>
                                    <span
                                        className={
                                            health?.criticalCount
                                                ? 'font-technical text-xs font-semibold text-danger-strong'
                                                : health?.warnCount
                                                  ? 'font-technical text-xs font-semibold text-warn-strong'
                                                  : 'font-technical text-xs text-success-strong'
                                        }
                                    >
                                        {health?.criticalCount
                                            ? `${health.criticalCount} critical`
                                            : health?.warnCount
                                              ? `${health.warnCount} warning`
                                              : 'Clear'}
                                    </span>
                                </Link>
                            );
                        })}
                    </div>
                    {daysInMonth.length === 0 ? (
                        <div className="p-4">
                            <EmptyState title={uiText('no_scheduled_days_this_month')}>
                                {uiText(
                                    'click_any_date_on_the_calendar_grid_above_or_create_an_empty_day_on_the_right',
                                )}
                            </EmptyState>
                        </div>
                    ) : null}
                </div>

                <form action={createDay} className="surface-panel grid h-fit gap-3 p-4">
                    <FormHeader
                        title={uiText('create_empty_day')}
                        detail={uiText(
                            'initialize_a_blank_broadcast_date_ready_for_manual_block_placement',
                        )}
                    />
                    <Field label={uiText('broadcast_date')}>
                        <input
                            name="date"
                            type="date"
                            required
                            className="px-3 py-2 font-technical text-sm font-normal"
                            defaultValue={today}
                        />
                    </Field>
                    <SubmitButton className="btn-primary w-full" pendingLabel={uiText('creating')}>
                        {uiText('create_empty_day_sc47255d34c')}
                    </SubmitButton>
                </form>
            </section>
        </AdminShell>
    );
}

function parseMonth(value: string) {
    const match = value.match(/^(\d{4})-(\d{2})/);

    if (!match) {
        const now = new Date();

        return { year: now.getUTCFullYear(), month: now.getUTCMonth() + 1 };
    }

    return { year: Number(match[1]), month: Number(match[2]) };
}

function buildMonthGrid(year: number, month: number) {
    const first = new Date(Date.UTC(year, month - 1, 1));
    const start = new Date(first);
    start.setUTCDate(first.getUTCDate() - first.getUTCDay());

    return Array.from({ length: 42 }, (_, index) => {
        const date = new Date(start);
        date.setUTCDate(start.getUTCDate() + index);

        return date.toISOString().slice(0, 10);
    });
}

function addMonths(year: number, month: number, delta: number) {
    const date = new Date(Date.UTC(year, month - 1 + delta, 1));

    return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 };
}

function monthKey(year: number, month: number) {
    return `${year}-${String(month).padStart(2, '0')}`;
}

function monthLabel(year: number, month: number) {
    return new Intl.DateTimeFormat('en', {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
    }).format(new Date(Date.UTC(year, month - 1, 1)));
}

function monthDateRange(year: number, month: number) {
    const start = new Date(Date.UTC(year, month - 1, 1));
    const end = new Date(Date.UTC(year, month, 0));

    return {
        start: start.toISOString().slice(0, 10),
        end: end.toISOString().slice(0, 10),
    };
}
