import {
    BookOpen,
    CalendarDays,
    Clapperboard,
    HeartPulse,
    ListChecks,
    PackageOpen,
    RadioTower,
    Shield,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { PublicShell } from '@/components/public/public-shell';

export const metadata: Metadata = {
    title: 'Operator Manual',
    description:
        'Complete technical and operational manual for Broadcast Planner: intake, daily scheduling, preflight runbooks, and browser-based playout.',
};

const workflowSteps = [
    'Open Prepare and add or sync videos, graphics, slides, audio, Public media shows, guest plates, weather cities and live endpoints.',
    'Create guest records and individualized guest lineup plates when the programming needs guest cards.',
    'Open Program to create the broadcast day, build the rundown and assign ready media, slides or live streams.',
    'Use Loop Builder for silent slide loops. Save as scheduled blocks, fallback carousel, or both.',
    'Enable the optional Previously Recorded bug on normal video programs when needed.',
    'Confirm fallback policy before active: block fallback, day fallback, global fallback video or visual fallback carousel.',
    'Resolve critical health issues before the signal goes live.',
    'Complete runbook preflight checks.',
    'Set the day active.',
    'Open Operate, launch Live Browser Output, click Start Output, then capture the browser in OBS or vMix.',
    'During live, watch active block, next block, fallback reason, drift, playback state and runbook notes.',
    'Stop broadcast from Output and complete shutdown checks.',
];

const sections = [
    {
        title: 'Prepare',
        icon: PackageOpen,
        body: 'Unified intake for uploaded media, remote URLs, music beds, Public media episodes, guests, weather cities, data plates and reusable graphics before anything reaches air. Uploaded ads/promos and guest media play through the public app media proxy even when Supabase storage is local.',
        href: '/admin/prepare',
    },
    {
        title: 'Guests',
        icon: Clapperboard,
        body: 'Create guest records with URL or uploaded photo/video media, then build one Guest Lineup plate per show segment or guest group.',
        href: '/admin/guests',
    },
    {
        title: 'Program',
        icon: CalendarDays,
        body: 'Build a broadcast day as a timed rundown. Program owns Calendar, Schedule, Loop Builder, fallback policy and schedule health.',
        href: '/admin/program',
    },
    {
        title: 'Runbook',
        icon: ListChecks,
        body: 'Give operators a repeatable checklist for preflight, live operation, incident response and shutdown.',
        href: '/admin/runbook',
    },
    {
        title: 'Operate',
        icon: RadioTower,
        body: 'Live control-room hub for Output, health, runbook, audit, current block, next block, fallback state and recovery actions.',
        href: '/admin/operate',
    },
    {
        title: 'Preview',
        icon: Clapperboard,
        body: 'Check Public media, HLS, MP4, images, audio-backed slides and fallback behavior before a block becomes part of the active day.',
        href: '/admin/calendar',
    },
    {
        title: 'Health',
        icon: HeartPulse,
        body: 'Confirm environment, Supabase, storage, Public media, Reuters, output token, schema and Go Live Drill readiness from one screen.',
        href: '/admin/health',
    },
];

const operatorHubs = [
    {
        name: 'Prepare',
        href: '/admin/prepare',
        promise: 'Create and review content before it reaches a day.',
        items: ['Assets', 'Public media', 'Music', 'Guests', 'Weather', 'Data plates'],
    },
    {
        name: 'Program',
        href: '/admin/program',
        promise: 'Build the daily signal and define what protects it.',
        items: ['Calendar', 'Schedule', 'Loop Builder', 'Fallback', 'Health'],
    },
    {
        name: 'Operate',
        href: '/admin/operate',
        promise: 'Run the live signal and recover from problems fast.',
        items: ['Output', 'Audio unlock', 'Runbook', 'Health', 'Audit'],
    },
];

const limits = [
    'Production app is live and usable with an operator present.',
    'Browser output has been confirmed through web player, vMix and OBS.',
    'Uploaded ads/promos use the public app proxy; older 127.0.0.1 asset URLs were backfilled.',
    'Guest lineup plates now use operator-configured guests, uploaded/remote photos and short muted videos.',
    'Prepare, Program and Operate hubs reduce the visible operator path while keeping direct routes available.',
    'Loop Builder can create scheduled slide loops, set the global visual fallback carousel, or do both.',
    'Weather plates can be created per city from the admin graphics surface.',
    'Metals use an optional external data provider; weather falls back to Open-Meteo when OpenWeather is not configured.',
    'Calendar/event plates use the Supabase events table from the latest migration/bootstrap SQL.',
    'Previously Recorded bugs apply only to normal video program blocks, not ads, promos, slides, images, fallbacks, Reuters or manual overrides.',
    'The final broadcast plate design still needs a visual remodel.',
    'OpenNext/Cloudflare Workers is configured as an alternate deploy path but still needs a real Workers smoke before becoming primary.',
    'Browser audio requires one operator click after load or reload.',
    'Reuters endpoints are dynamic; refresh expired URLs before or during air.',
    'Fallback assets are required for reliable unattended operation.',
    'Secrets must stay in environment variables or encrypted settings.',
];

const recentUpdates = [
    'Browser output was confirmed in the web player, vMix and OBS.',
    'Schedule now highlights the block that was just created.',
    'Calendar blocks show start/end ranges and a readable duration chip.',
    'Gaps show their full time range so operators can fill the right window faster.',
    'Admin navigation is now grouped around Prepare, Program and Operate.',
    'Loop Builder separates scheduled loops from fallback-only carousel updates.',
    'Local Supabase media uploads now play publicly through /api/media/assets/:assetId.',
    'Deploy/read-only smoke scripts now persist the latest smoke result for health checks.',
    'Guest lineup plates can now be individualized per slide from /admin/guests.',
    'Metals plates use an optional external provider for gold and silver with Pyth fallback.',
    'Weather plates now have a no-key Open-Meteo fallback.',
    'Calendar/event plates now use a persisted events table.',
    'Normal video programs can show a four-corner Previously Recorded bug in browser output.',
    'The US debt plate no longer depends on a missing background asset.',
    'Supabase bootstrap SQL is available for setting up a fresh backend.',
    'A standalone guest lineup SQL migration is available at /manual/guest-lineup-migration.sql.',
    'OpenNext/Cloudflare Workers deploy scripts are configured for alternate production validation.',
];

export default function ManualPage() {
    return (
        <PublicShell>
            <section className="admin-grid border-b border-line py-14 sm:py-16">
                <div className="mx-auto max-w-6xl px-5 sm:px-6">
                    <p className="eyebrow text-accent-positive">Technical Documentation</p>
                    <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
                        Operator Manual
                    </h1>
                    <p className="mt-4 max-w-3xl text-base leading-7 text-muted">
                        Broadcast Planner is the broadcast control room: build the schedule, protect
                        every block with fallbacks, run preflight and send a browser-based signal
                        into OBS or vMix. This page is public; admin actions still require login.
                    </p>
                    <div className="mt-6 flex flex-wrap gap-2">
                        <Link className="btn-primary" href="/admin/prepare">
                            Prepare
                        </Link>
                        <Link className="btn-secondary" href="/admin/program">
                            Program
                        </Link>
                        <Link className="btn-secondary" href="/admin/operate">
                            Operate
                        </Link>
                        <Link className="btn-secondary" href="/pending">
                            Roadmap / Pending
                        </Link>
                        <Link className="btn-secondary" href="/notion">
                            Status & Runbook Ref
                        </Link>
                    </div>
                </div>
            </section>

            <div className="mx-auto max-w-6xl px-5 py-10 sm:px-6">
                <section className="grid gap-3 border-b border-line pb-8 md:grid-cols-4">
                    <ManualMetric label="Status" value="Production live" />
                    <ManualMetric label="Workflow" value="Prepare → Program → Operate" />
                    <ManualMetric label="Output" value="Browser playout" />
                    <ManualMetric label="Backend" value="Supabase" />
                </section>

                <section className="border-b border-line py-10">
                    <div className="flex items-center gap-3">
                        <RadioTower size={20} className="text-accent-positive" aria-hidden="true" />
                        <h2 className="font-display text-2xl font-semibold text-ink">
                            Operator Map
                        </h2>
                    </div>
                    <div className="mt-5 grid gap-4 md:grid-cols-3">
                        {operatorHubs.map((hub, index) => (
                            <Link
                                key={hub.name}
                                href={hub.href}
                                className="surface-panel group flex min-h-[15rem] flex-col justify-between p-5 transition hover:-translate-y-0.5 hover:border-accent-positive/60 hover:bg-surface-high"
                            >
                                <span>
                                    <span className="grid h-8 w-8 place-items-center rounded-md bg-accent-positive font-technical text-xs font-bold text-panel">
                                        0{index + 1}
                                    </span>
                                    <span className="mt-4 block font-display text-xl font-semibold text-ink">
                                        {hub.name}
                                    </span>
                                    <span className="mt-2 block text-sm leading-6 text-muted">
                                        {hub.promise}
                                    </span>
                                    <span className="mt-4 flex flex-wrap gap-1.5">
                                        {hub.items.map((item) => (
                                            <span
                                                key={item}
                                                className="rounded border border-line bg-panel-soft px-2 py-0.5 font-technical text-[11px] font-medium text-muted"
                                            >
                                                {item}
                                            </span>
                                        ))}
                                    </span>
                                </span>
                                <span className="mt-5 text-xs font-semibold text-accent-positive group-hover:underline">
                                    Open {hub.name} →
                                </span>
                            </Link>
                        ))}
                    </div>
                </section>

                <section className="border-b border-line py-10">
                    <div className="flex items-center gap-3">
                        <BookOpen size={20} className="text-accent-positive" aria-hidden="true" />
                        <h2 className="font-display text-2xl font-semibold text-ink">
                            Go Live Workflow
                        </h2>
                    </div>
                    <ol className="mt-5 grid gap-3 md:grid-cols-2">
                        {workflowSteps.map((step, index) => (
                            <li key={step} className="surface-panel flex gap-3.5 p-4">
                                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-accent-positive font-technical text-xs font-bold text-panel">
                                    {index + 1}
                                </span>
                                <span className="text-sm leading-6 text-ink/85">{step}</span>
                            </li>
                        ))}
                    </ol>
                </section>

                <section className="border-b border-line py-10">
                    <h2 className="font-display text-2xl font-semibold text-ink">Core Surfaces</h2>
                    <div className="mt-5 grid gap-4 md:grid-cols-2">
                        {sections.map((section) => (
                            <article key={section.title} className="surface-panel p-5">
                                <div className="flex items-center justify-between gap-4">
                                    <div className="flex items-center gap-3">
                                        <section.icon
                                            size={20}
                                            className="text-accent-positive"
                                            aria-hidden="true"
                                        />
                                        <h3 className="font-display text-lg font-semibold text-ink">
                                            {section.title}
                                        </h3>
                                    </div>
                                    <Link
                                        className="btn-secondary min-h-8 px-3 text-xs"
                                        href={section.href}
                                    >
                                        Open
                                    </Link>
                                </div>
                                <p className="mt-3 text-sm leading-6 text-muted">{section.body}</p>
                            </article>
                        ))}
                    </div>
                </section>

                <section className="border-b border-line py-10">
                    <h2 className="font-display text-2xl font-semibold text-ink">Latest Updates</h2>
                    <div className="mt-5 grid gap-3 md:grid-cols-2">
                        {recentUpdates.map((item) => (
                            <div
                                key={item}
                                className="surface-panel p-4 text-sm leading-6 text-ink/80"
                            >
                                {item}
                            </div>
                        ))}
                    </div>
                </section>

                <section className="pt-10">
                    <div className="surface-panel p-6">
                        <div className="flex items-center gap-3">
                            <Shield size={20} className="text-accent-positive" aria-hidden="true" />
                            <h2 className="font-display text-xl font-semibold text-ink">
                                Current Limits & Notes
                            </h2>
                        </div>
                        <ul className="mt-4 grid gap-2 text-sm leading-6 text-muted">
                            {limits.map((limit) => (
                                <li key={limit} className="flex items-start gap-2.5">
                                    <span
                                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-positive"
                                        aria-hidden="true"
                                    />
                                    <span>{limit}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>
            </div>
        </PublicShell>
    );
}

function ManualMetric({ label, value }: { label: string; value: string }) {
    return (
        <div className="surface-panel p-4">
            <p className="technical-label text-[10px] text-muted">{label}</p>
            <p className="mt-2 font-display text-lg font-semibold text-ink">{value}</p>
        </div>
    );
}
