import { AlertTriangle, CheckCircle2, Clock3, ListChecks, Sparkles } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { PublicShell } from '@/components/public/public-shell';

export const metadata: Metadata = {
    title: 'Roadmap & Status',
    description:
        'Current shipping status, completed broadcast milestones, upcoming priorities, and operational watchouts for Broadcast Planner.',
};

type Item = {
    title: string;
    detail: string;
    status: 'Done' | 'Next' | 'Later';
};

const liveNow: Item[] = [
    {
        title: 'Production playout path',
        detail: 'Browser output supports Public media, HLS, MP4, images, slides, audio-backed blocks, fallback, audio unlock and reload resume.',
        status: 'Done',
    },
    {
        title: 'End-to-end operator workflow',
        detail: 'Prepare, Program and Operate hubs guide content intake, daily rundown, health checks, output control and clean shutdown.',
        status: 'Done',
    },
    {
        title: 'Production guardrails',
        detail: 'Admin Health, schedule health, output monitor, audit, CSRF, rate limiting, output token protection and Supabase readiness are in place.',
        status: 'Done',
    },
    {
        title: 'Schedule creation feedback',
        detail: 'Newly-created blocks are highlighted, announced and shown with readable start/end ranges so operators can immediately see what changed.',
        status: 'Done',
    },
    {
        title: 'Loop Builder and fallback carousel',
        detail: 'Operators can create scheduled slide loops, update the visual fallback carousel, or do both from one explicit flow.',
        status: 'Done',
    },
    {
        title: 'OBS/vMix capture validation',
        detail: 'Browser output has been confirmed through the web player, vMix and OBS with the current capture flow.',
        status: 'Done',
    },
    {
        title: 'Migration kit',
        detail: 'The downloadable production bundle includes environment values and a Supabase bootstrap SQL for a fresh backend.',
        status: 'Done',
    },
    {
        title: 'Public upload playback',
        detail: 'Uploaded ads/promos stored in local Supabase now play through the public app media proxy instead of 127.0.0.1 storage URLs.',
        status: 'Done',
    },
    {
        title: 'Media URL backfill',
        detail: 'Older uploaded assets that pointed at 127.0.0.1 were rewritten to public app media proxy URLs.',
        status: 'Done',
    },
    {
        title: 'Persisted smoke status',
        detail: 'Deploy and read-only smoke scripts now write the latest smoke result for `/api/health`.',
        status: 'Done',
    },
    {
        title: 'OpenNext/Cloudflare deploy path',
        detail: 'Cloudflare Workers config and deploy scripts are present with dashboard vars preserved; smoke it before making it primary.',
        status: 'Done',
    },
    {
        title: 'Guest lineup plates',
        detail: 'Operators can create guests with URL or uploaded photo/video media, then build individualized Guest Lineup plates with selected guests.',
        status: 'Done',
    },
    {
        title: 'Real-data plate inputs',
        detail: 'Metals use an optional external data provider with fallback, weather uses Open-Meteo without a key, calendar/event plates use Supabase events, and debt no longer depends on a missing background.',
        status: 'Done',
    },
    {
        title: 'Previously Recorded bug',
        detail: 'Normal video programs can show a four-corner PREVIOUSLY RECORDED bug; ads, promos, slides, images, fallback, Reuters and manual overrides stay clean.',
        status: 'Done',
    },
];

const nextWork: Item[] = [
    {
        title: 'On-air plate redesign',
        detail: 'Remodel the visual language of cards, plates and output surfaces so the channel feels broadcast-ready.',
        status: 'Next',
    },
    {
        title: 'Output alerts',
        detail: 'Turn drift, stalled, waiting, silence and media error states into clear operator alerts.',
        status: 'Next',
    },
    {
        title: 'Named operator rollout',
        detail: 'Use named handles for normal work and keep bootstrap login only for emergency access.',
        status: 'Next',
    },
];

const later: Item[] = [
    {
        title: 'Schedule tools',
        detail: 'Copy day, recurring blocks, weekday templates and blackout dates.',
        status: 'Later',
    },
    {
        title: 'Library polish',
        detail: 'Asset preview modal, tags, editorial categories and faster review.',
        status: 'Later',
    },
    {
        title: 'Design system sweep',
        detail: 'Bring admin, manual and output surfaces into a tighter shared visual system.',
        status: 'Later',
    },
    {
        title: 'Broadcast upgrades',
        detail: 'Captions, recording, failover, multiple bitrates and direct OBS/vMix automation.',
        status: 'Later',
    },
];

const risks = [
    'Browser audio needs one operator click after load or reload.',
    'Reuters URLs can expire and must be refreshed before or during air.',
    'The current output is operational; final plate design still needs a broadcast-quality remodel.',
    'Cloudflare Workers/OpenNext should be smoke-tested before becoming the primary production path.',
    'Fallback assets must stay ready for unattended operation.',
];

export default function PendingPage() {
    return (
        <PublicShell>
            <section className="admin-grid border-b border-line py-14 sm:py-16">
                <div className="mx-auto max-w-6xl px-5 sm:px-6">
                    <p className="eyebrow text-accent-positive">Product Backlog</p>
                    <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
                        What Is Done, What Is Next
                    </h1>
                    <p className="mt-4 max-w-3xl text-base leading-7 text-muted">
                        Current shipping status for Broadcast Planner. The core product is live; the
                        remaining work is output design polish, stronger alerts, smoke visibility
                        and broadcast automation.
                    </p>
                    <div className="mt-6 flex flex-wrap gap-2">
                        <Link className="btn-primary" href="/manual">
                            Manual
                        </Link>
                        <Link className="btn-secondary" href="/admin/health">
                            Admin Health
                        </Link>
                        <Link className="btn-secondary" href="/admin/output">
                            Output
                        </Link>
                        <Link className="btn-secondary" href="/notion">
                            Status Reference
                        </Link>
                    </div>
                </div>
            </section>

            <div className="mx-auto max-w-6xl px-5 py-10 sm:px-6">
                <section className="grid gap-3 border-b border-line pb-8 md:grid-cols-3">
                    <Metric label="Current state" value="Production live" />
                    <Metric label="Main gate" value="Plate polish" />
                    <Metric label="Next value" value="Broadcast polish" />
                </section>

                <ItemGroup
                    title="Live Now"
                    icon={CheckCircle2}
                    intro="Core workflow is available in production."
                    items={liveNow}
                />
                <ItemGroup
                    title="Next"
                    icon={Clock3}
                    intro="Small list that matters before broader handoff."
                    items={nextWork}
                />
                <ItemGroup
                    title="Later"
                    icon={Sparkles}
                    intro="Useful capabilities after the live workflow is stable."
                    items={later}
                />

                <section className="border-t border-line py-10">
                    <div className="flex items-center gap-3">
                        <AlertTriangle size={20} className="text-warn-strong" aria-hidden="true" />
                        <h2 className="font-display text-2xl font-semibold text-ink">Watchouts</h2>
                    </div>
                    <div className="mt-5 grid gap-3 md:grid-cols-2">
                        {risks.map((risk) => (
                            <div
                                key={risk}
                                className="surface-panel border-warn-line/40 p-4 text-sm leading-6 text-ink/80"
                            >
                                {risk}
                            </div>
                        ))}
                    </div>
                </section>

                <section className="surface-panel p-6">
                    <div className="flex items-center gap-3">
                        <ListChecks size={20} className="text-accent-positive" aria-hidden="true" />
                        <h2 className="font-display text-xl font-semibold text-ink">
                            Definition of Workable
                        </h2>
                    </div>
                    <p className="mt-3 text-sm leading-6 text-muted">
                        A non-technical operator can use Prepare to create content, Program to build
                        the day, Operate to launch browser output, recover from reload, confirm
                        audio/video in OBS or vMix, and stop cleanly with an audit trail.
                    </p>
                </section>
            </div>
        </PublicShell>
    );
}

function ItemGroup({
    title,
    intro,
    icon: Icon,
    items,
}: {
    title: string;
    intro: string;
    icon: typeof CheckCircle2;
    items: Item[];
}) {
    return (
        <section className="border-b border-line py-10 last:border-b-0">
            <div className="flex items-center gap-3">
                <Icon size={20} className="text-accent-positive" aria-hidden="true" />
                <div>
                    <h2 className="font-display text-2xl font-semibold text-ink">{title}</h2>
                    <p className="mt-0.5 text-sm text-muted">{intro}</p>
                </div>
            </div>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
                {items.map((item) => (
                    <article key={item.title} className="surface-panel p-5">
                        <div className="flex items-start justify-between gap-3">
                            <h3 className="font-display text-base font-semibold text-ink">
                                {item.title}
                            </h3>
                            <span className={statusClass(item.status)}>{item.status}</span>
                        </div>
                        <p className="mt-2.5 text-sm leading-6 text-muted">{item.detail}</p>
                    </article>
                ))}
            </div>
        </section>
    );
}

function Metric({ label, value }: { label: string; value: string }) {
    return (
        <div className="surface-panel p-4">
            <p className="technical-label text-[10px] text-muted">{label}</p>
            <p className="mt-2 font-display text-lg font-semibold text-ink">{value}</p>
        </div>
    );
}

function statusClass(status: Item['status']) {
    const base =
        'shrink-0 rounded border px-2 py-0.5 font-technical text-[11px] font-semibold uppercase';

    if (status === 'Done') {
        return `${base} border-success-line bg-success-soft text-success-strong`;
    }

    if (status === 'Next') {
        return `${base} border-warn-line bg-warn-soft text-warn-strong`;
    }

    return `${base} border-line bg-panel-soft text-muted`;
}
