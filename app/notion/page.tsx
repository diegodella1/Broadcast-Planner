import { CheckCircle2, RadioTower, Terminal } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { PublicShell } from '@/components/public/public-shell';

import type { ReactNode } from 'react';

export const metadata: Metadata = {
    title: 'Operational Status & Reference',
    description:
        'Production status report, verification gates, standard operator workflow, and pre-air checklist for Broadcast Planner.',
};

const shipped = [
    'Single-tenant broadcast operator console',
    'Named operators, admin sessions and role guards',
    'Rate limiting, CSRF protection and output token flow',
    'Admin health checks and Go Live Drill',
    'Daily schedule builder with schedule health polling',
    'Unified Prepare, Program and Operate operator hubs',
    'Schedule add-block confirmation with highlighted placement and readable time ranges',
    'Loop Builder for scheduled slide loops, visual fallback carousel, or both',
    'Runbook for preflight, live operation, incident notes and shutdown',
    'Output overrides for urgent live cuts',
    'Music preferences for slides, images and visual fallbacks',
    'Dynamic Reuters HLS/RTMP stream snapshots',
    'External metals data integration with Pyth fallback for gold and silver plates',
    'Open-Meteo weather fallback when OpenWeather is not configured',
    'Supabase events table for calendar/event plates',
    'Browser output for OBS/vMix capture',
    'Previously Recorded bug for normal video programs with four-corner placement',
    'Browser output confirmed in web player, vMix and OBS',
    'Public media proxy for uploaded ads/promos stored in local Supabase Storage',
    'Guest records and individualized Guest Lineup plates with URL or uploaded photo/video media',
    'Time-accurate video reload resume',
    'Audit identity for critical operations',
    'Supabase readiness schema and fresh-project bootstrap SQL',
    'Persisted smoke status for deploy/read-only smoke checks',
    'OpenNext/Cloudflare Workers deploy path configured',
];

const verification = [
    'typecheck passed',
    'lint passed',
    'format check passed',
    'i18n check passed',
    'security service-role guard passed',
    'audit trail guard passed',
    'Vitest unit suite passed',
    'Next production build passed',
    'local production deploy passed',
    'local read-only smoke passed',
    'public production read-only smoke passed',
];

const nextSteps = [
    'Provision day-to-day named operators and keep bootstrap token as emergency-only access.',
    'Remodel the visual design of cards, plates and output surfaces for final broadcast identity.',
    'Add output drift monitoring and incident prompts for silence, black output and stalled video.',
    'Finish i18n and validation copy cleanup.',
    'Smoke-test a real OpenNext/Cloudflare Workers deploy before making it production-primary.',
];

const operationSteps = [
    {
        name: '1. Prepare content',
        route: '/admin/prepare',
        actions: [
            'Upload videos, images, audio and graphics from the Prepare hub.',
            'Sync Public media or open the direct Public media route from Prepare.',
            'Register remote URLs when needed.',
            'Create weather city plates and data plates before scheduling.',
            'Mark assets as ready only after reviewing playback, duration and fallback.',
        ],
    },
    {
        name: '2. Prepare guest plates',
        route: '/admin/guests',
        actions: [
            'Create guest records with name, role, company, host, program, category and appearance time.',
            'Use either URL fields or uploaded files for guest photos and short muted videos.',
            'Create one Guest Lineup plate per editorial group, for example guests 1-4, guests 5-7 or a single featured guest.',
            'Preview each guest plate before scheduling it.',
        ],
    },
    {
        name: '3. Program the day',
        route: '/admin/program',
        actions: [
            'Create or open the programming day.',
            'Add blocks in chronological order from Schedule.',
            'Use Loop Builder for silent slide loops.',
            'Choose scheduled loop, fallback carousel only, or both.',
            'Assign an asset, slide or Reuters stream.',
            'For Reuters, paste the current HLS/RTMP endpoint because those URLs are dynamic.',
        ],
    },
    {
        name: '4. Review the schedule',
        route: '/admin/schedule/<date>',
        actions: [
            'Fix gaps.',
            'Fix overlaps.',
            'Resolve missing or not-ready assets.',
            'Review fallback policy: block fallback, day fallback, global fallback video or visual fallback carousel.',
            'Use schedule health deep links to jump directly to the affected block.',
        ],
    },
    {
        name: '5. Complete the runbook',
        route: '/admin/runbook/<date>',
        actions: [
            'Complete preflight before going live.',
            'Record live operation notes.',
            'Use incident mode if there is degradation.',
            'Complete shutdown after the broadcast ends.',
        ],
    },
    {
        name: '6. Go live',
        route: '/admin/operate',
        actions: [
            'Activate the correct day.',
            'Open Output from Operate.',
            'Open Browser Output.',
            'Click Start Output once to unlock audio.',
            'Capture the browser or window in OBS/vMix.',
            'Confirm that the monitor shows the expected current block and next block.',
        ],
    },
    {
        name: '7. Operate during live',
        route: '/admin/operate',
        actions: [
            'Monitor current block, next block, fallback reason, playlist/audio state and playback errors.',
            'Use Reuters live override only when the output must cut immediately to a dynamic endpoint.',
            'Return to schedule when the override ends.',
        ],
    },
    {
        name: '8. Stop broadcast',
        route: '/admin/output',
        actions: [
            'Use Stop broadcast.',
            'Confirm that active overrides are cleared.',
            'Complete shutdown checks.',
            'Review the audit log.',
        ],
    },
];

const preAirChecks = [
    '/api/health returns ok:true.',
    'Supabase check OK.',
    'Schema/migrations OK.',
    'Storage buckets OK.',
    'Public media token/playback ready.',
    'Reuters readiness OK if Reuters is used.',
    'OUTPUT_CAPTURE_TOKEN configured.',
    'Browser output opens on the capture machine.',
    'Start Output unlocks audio.',
    'Reload mid-video resumes near the expected schedule offset.',
    'Slide output renders in the capture runtime.',
    'Fallback defined.',
    'Runbook preflight complete.',
];

const releaseGates = [
    'npm run typecheck',
    'npm run lint',
    'npm run format:check',
    'npm run i18n:check',
    'npm run security:service-role',
    'npm run security:audit-trail',
    'npm test',
    'npm run build',
    'bash scripts/local_readonly_smoke.sh',
    'bash scripts/prod_readonly_smoke.sh',
];

export default function NotionStatusPage() {
    const h2Class = 'mt-10 font-display text-2xl font-semibold tracking-tight text-ink';
    const h3Class = 'mt-6 font-display text-lg font-semibold text-ink';
    const listClass = 'list-disc space-y-1.5 pl-5 text-sm leading-6 text-muted';
    const numberListClass = 'list-decimal space-y-1.5 pl-5 text-sm leading-6 text-muted';
    const codeClass =
        'rounded border border-line bg-panel-soft px-1.5 py-0.5 font-technical text-xs text-info-strong';

    return (
        <PublicShell>
            <section className="admin-grid border-b border-line py-14 sm:py-16">
                <div className="mx-auto max-w-5xl px-5 sm:px-6">
                    <p className="eyebrow text-accent-positive">Status & Runbook Reference</p>
                    <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
                        Broadcast Planner status
                    </h1>
                    <p className="mt-4 max-w-3xl text-base leading-7 text-muted">
                        Consolidated release status, operator hub map, pre-air checklist, and
                        release verification gates.
                    </p>
                    <div className="mt-6 flex flex-wrap gap-2">
                        <Link className="btn-primary" href="/manual">
                            Full manual
                        </Link>
                        <Link className="btn-secondary" href="/pending">
                            Pending / Roadmap
                        </Link>
                        <Link className="btn-secondary" href="/admin/health">
                            System Health
                        </Link>
                    </div>
                </div>
            </section>

            <div className="mx-auto max-w-5xl px-5 py-10 sm:px-6">
                <article className="space-y-8 text-base leading-7 text-ink/85">
                    <Callout>
                        Status: <strong className="text-ink">production live.</strong> Ready for
                        controlled broadcast operation with an operator present. Browser output has
                        been confirmed in web player, vMix and OBS; guest lineup plates, metals,
                        weather and calendar/event plates now use real data paths or
                        operator-managed inputs.
                    </Callout>

                    <section className="surface-panel p-6">
                        <h2 className="font-display text-2xl font-semibold text-ink">
                            Current status
                        </h2>
                        <p className="mt-3 text-sm leading-6 text-muted">
                            Broadcast Planner is the broadcast control room. It gives operators one
                            place to prepare content, program the daily rundown, check schedule
                            risk, run preflight and send browser playout into OBS or vMix.
                        </p>
                        <p className="mt-3 text-sm leading-6 text-muted">
                            The admin workflow is grouped by intent: Prepare for content and plates,
                            Program for day/rundown/loop/fallback work and Operate for live output,
                            health, runbook and recovery.
                        </p>

                        <h2 className={h2Class}>Operator map</h2>
                        <div className="mt-4 overflow-x-auto rounded-lg border border-line">
                            <table className="w-full min-w-[600px] border-collapse text-sm">
                                <thead>
                                    <tr className="border-b border-line bg-panel-soft text-left text-xs uppercase tracking-wider text-muted">
                                        <th className="px-4 py-2.5 font-semibold">Hub</th>
                                        <th className="px-4 py-2.5 font-semibold">Route</th>
                                        <th className="px-4 py-2.5 font-semibold">Use when</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-line">
                                    <tr>
                                        <td className="px-4 py-3 font-semibold text-ink">
                                            Prepare
                                        </td>
                                        <td className="px-4 py-3">
                                            <code className={codeClass}>/admin/prepare</code>
                                        </td>
                                        <td className="px-4 py-3 text-muted">
                                            Create media, music, guest plates, weather and data
                                            plates.
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className="px-4 py-3 font-semibold text-ink">
                                            Program
                                        </td>
                                        <td className="px-4 py-3">
                                            <code className={codeClass}>/admin/program</code>
                                        </td>
                                        <td className="px-4 py-3 text-muted">
                                            Build the day, create loops, set fallback and fix
                                            health.
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className="px-4 py-3 font-semibold text-ink">
                                            Operate
                                        </td>
                                        <td className="px-4 py-3">
                                            <code className={codeClass}>/admin/operate</code>
                                        </td>
                                        <td className="px-4 py-3 text-muted">
                                            Run output, unlock audio, monitor fallback and recover
                                            live.
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                        <p className="mt-4 text-sm leading-6 text-muted">
                            The workflow is browser-output-first: the operator opens Browser Output
                            from Admin Output, clicks Start Output once to unlock audio and captures
                            the page in OBS/vMix. Reload recovery seeks video to the current
                            scheduled offset so the signal can resume near the correct moment.
                        </p>

                        <h2 className={h2Class}>Implemented and applied</h2>
                        <ul className={`mt-3 ${listClass}`}>
                            {shipped.map((item) => (
                                <li key={item}>{item}</li>
                            ))}
                        </ul>

                        <h2 className={h2Class}>Production verification</h2>
                        <ul className={`mt-3 ${listClass}`}>
                            {verification.map((item) => (
                                <li key={item}>{item}</li>
                            ))}
                        </ul>

                        <h2 className={h2Class}>Health status</h2>
                        <ul className={`mt-3 ${listClass}`}>
                            <li>/api/health returns ok: true after deploy checks.</li>
                            <li>
                                Status can show degraded when there is no live day loaded or the
                                persisted smoke status is stale/failing.
                            </li>
                            <li>
                                Schema, Supabase, storage, Public media, Reuters and output checks
                                are healthy.
                            </li>
                            <li>
                                Uploaded local-storage assets play through{' '}
                                <code className={codeClass}>/api/media/assets/&lt;assetId&gt;</code>
                                .
                            </li>
                        </ul>

                        <h2 className={h2Class}>Next steps</h2>
                        <ol className={`mt-3 ${numberListClass}`}>
                            {nextSteps.map((item) => (
                                <li key={item}>{item}</li>
                            ))}
                        </ol>
                    </section>

                    <section className="surface-panel p-6">
                        <div className="flex items-center gap-2.5">
                            <RadioTower
                                size={20}
                                className="text-accent-positive"
                                aria-hidden="true"
                            />
                            <h2 className="font-display text-2xl font-semibold text-ink">
                                Operations manual
                            </h2>
                        </div>
                        <p className="mt-3 text-sm leading-6 text-muted">
                            Broadcast Planner turns a daily broadcast plan into an operator-run
                            signal: media library, schedule, runbook, fallbacks, live monitor and
                            fullscreen browser output.
                        </p>

                        <h3 className={h3Class}>Standard workflow</h3>
                        <div className="mt-3 overflow-x-auto rounded-lg border border-line">
                            <table className="w-full min-w-[600px] border-collapse text-sm">
                                <thead>
                                    <tr className="border-b border-line bg-panel-soft text-left text-xs uppercase tracking-wider text-muted">
                                        <th className="px-4 py-2.5 font-semibold">Step</th>
                                        <th className="px-4 py-2.5 font-semibold">Route</th>
                                        <th className="px-4 py-2.5 font-semibold">
                                            Primary action
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-line">
                                    {operationSteps.map((step) => (
                                        <tr key={step.name}>
                                            <td className="px-4 py-3 font-semibold text-ink">
                                                {step.name}
                                            </td>
                                            <td className="px-4 py-3">
                                                <code className={codeClass}>{step.route}</code>
                                            </td>
                                            <td className="px-4 py-3 text-muted">
                                                {step.actions[0]}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="mt-6 grid gap-4 md:grid-cols-2">
                            {operationSteps.map((step) => (
                                <section
                                    key={step.name}
                                    className="rounded-lg border border-line bg-panel-soft p-4"
                                >
                                    <h3 className="font-display text-base font-semibold text-ink">
                                        {step.name}
                                    </h3>
                                    <p className="mt-1 text-xs text-muted">
                                        <code className={codeClass}>{step.route}</code>
                                    </p>
                                    <ul className={`mt-3 ${listClass}`}>
                                        {step.actions.map((action) => (
                                            <li key={action}>{action}</li>
                                        ))}
                                    </ul>
                                </section>
                            ))}
                        </div>

                        <h3 className={h3Class}>Pre-air checks</h3>
                        <ul className={`mt-3 ${listClass}`}>
                            {preAirChecks.map((item) => (
                                <li key={item}>{item}</li>
                            ))}
                        </ul>

                        <h3 className="mt-8 flex items-center gap-2 font-display text-lg font-semibold text-ink">
                            <Terminal
                                size={16}
                                className="text-accent-positive"
                                aria-hidden="true"
                            />
                            Verification commands
                        </h3>
                        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                            {releaseGates.map((gate) => (
                                <li
                                    key={gate}
                                    className="rounded-md border border-line bg-panel-soft px-3 py-2 font-technical text-xs text-info-strong"
                                >
                                    {gate}
                                </li>
                            ))}
                        </ul>
                    </section>
                </article>
            </div>
        </PublicShell>
    );
}

function Callout({ children }: { children: ReactNode }) {
    return (
        <div className="flex items-start gap-3 rounded-lg border border-success-line bg-success-soft/50 px-4 py-3.5 text-sm leading-6 text-ink/90">
            <CheckCircle2
                size={18}
                className="mt-0.5 shrink-0 text-success-strong"
                aria-hidden="true"
            />
            <p>{children}</p>
        </div>
    );
}
