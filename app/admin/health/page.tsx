import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

import { AdminShell } from '@/components/admin/admin-shell';
import { ActionHint, ClearStateBadge, Notice } from '@/components/ui';
import { collectOperatorHealth, type OperatorHealthCheck } from '@/lib/health/health-checks';

export const dynamic = 'force-dynamic';

export default async function AdminHealthPage() {
    const report = await collectOperatorHealth();
    const checks = Object.values(report.checks);
    const failed = checks.filter((check) => check.status === 'fail').length;
    const degraded = checks.filter((check) => check.status === 'degraded').length;

    return (
        <AdminShell
            title="Admin Health"
            description="Operator-visible readiness checks for production playout."
        >
            {failed ? (
                <Notice tone="danger" title="Production blockers">
                    {failed} checks are failing. Resolve them before unattended operation.
                </Notice>
            ) : degraded ? (
                <Notice tone="warn" title="Degraded readiness">
                    {degraded} checks need attention before handoff.
                </Notice>
            ) : (
                <Notice tone="ok" title="Health checks passing">
                    Core runtime, integrations and output checks are ready.
                </Notice>
            )}

            <section className="surface-panel overflow-hidden">
                <div className="border-b border-line bg-panel-soft px-4 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2 className="font-display text-base font-semibold text-ink">
                            Readiness checklist
                        </h2>
                        <p className="font-technical text-xs text-muted">
                            {failed} failing · {degraded} degraded · {checks.length} checks · uptime{' '}
                            {report.uptime}s
                        </p>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                        Green checks are ready. Amber checks should be reviewed. Red checks block
                        production.
                    </p>
                </div>
                <div className="divide-y divide-line">
                    {checks.map((check) => (
                        <HealthRow key={check.id} check={check} />
                    ))}
                </div>
            </section>

            <section className="surface-panel mt-5 p-5">
                <p className="eyebrow text-accent-positive">Go Live Drill</p>
                <h2 className="mt-1.5 font-display text-xl font-semibold text-ink">
                    Browser output certification
                </h2>
                <p className="mt-1.5 max-w-3xl text-sm leading-6 text-muted">
                    Run this on the actual OBS/vMix capture machine before trusting the browser
                    output path. A normal Chrome test is useful, but it does not certify the capture
                    runtime.
                </p>
                <ol className="mt-4 grid gap-2.5 text-sm text-ink/90 md:grid-cols-2">
                    {[
                        'Today has an active program day and a block covering the current playout time.',
                        'Open Browser Output from Admin Output on the capture machine.',
                        'Click Start Output and confirm video plus audio in OBS/vMix.',
                        'Reload mid-video, click Start Output again if shown, and confirm the video resumes near the expected time.',
                        'Open a slide block or preview and confirm it renders in the capture runtime.',
                        'Force or simulate bad media and confirm approved fallback appears.',
                        'Confirm debug output shows low drift: currentTime within 2 seconds of expectedOffset.',
                    ].map((item, index) => (
                        <li
                            key={item}
                            className="flex gap-3 rounded-lg border border-line bg-panel-soft p-3.5"
                        >
                            <span className="grid h-6 w-6 shrink-0 place-items-center rounded border border-info-line bg-info-soft font-technical text-xs font-bold text-info-strong">
                                {index + 1}
                            </span>
                            <span className="leading-5 text-muted">{item}</span>
                        </li>
                    ))}
                </ol>
            </section>
        </AdminShell>
    );
}

function HealthRow({ check }: { check: OperatorHealthCheck }) {
    const content = (
        <>
            <p className="font-semibold text-ink">{check.label}</p>
            <div>
                <ClearStateBadge
                    tone={
                        check.status === 'ok'
                            ? 'ok'
                            : check.status === 'degraded'
                              ? 'warn'
                              : 'danger'
                    }
                >
                    {statusLabel(check.status)}
                </ClearStateBadge>
            </div>
            <div className="min-w-0">
                <p className="text-sm leading-6 text-muted">{check.message}</p>
                {check.status !== 'ok' ? (
                    <div className="mt-2">
                        <ActionHint
                            label="Action"
                            tone={check.status === 'fail' ? 'danger' : 'warn'}
                        >
                            {healthAction(check)}
                        </ActionHint>
                    </div>
                ) : null}
            </div>
            {check.href ? (
                <span className="hidden items-center justify-end text-muted md:flex">
                    <ArrowRight size={15} aria-hidden="true" />
                </span>
            ) : null}
        </>
    );
    const className =
        'grid gap-3 p-4 md:grid-cols-[180px_140px_minmax(0,1fr)_24px] md:items-start';

    return check.href ? (
        <Link href={check.href} className={`${className} transition-colors hover:bg-surface-high`}>
            {content}
        </Link>
    ) : (
        <div className={className}>{content}</div>
    );
}

function statusLabel(status: OperatorHealthCheck['status']) {
    if (status === 'ok') {
        return 'OK';
    }

    if (status === 'degraded') {
        return 'Needs attention';
    }

    return 'Blocked';
}

function healthAction(check: OperatorHealthCheck) {
    if (check.href) {
        return 'Open the linked admin page and fix this before handoff.';
    }

    if (check.id === 'smoke') {
        return 'Run the deploy or read-only smoke script so this status is fresh.';
    }

    if (check.id === 'storage') {
        return 'Create or verify the required storage buckets.';
    }

    if (check.id === 'env') {
        return 'Fix the production environment variables and restart the app.';
    }

    return 'Review this check before broadcast operation.';
}
