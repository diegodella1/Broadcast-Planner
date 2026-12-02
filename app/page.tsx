import {
    Activity,
    ArrowRight,
    CalendarDays,
    CheckCircle2,
    Clapperboard,
    Clock,
    Layers,
    MonitorPlay,
    Music,
    Radio,
    ShieldCheck,
    SlidersHorizontal,
    Zap,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { PublicShell } from '@/components/public/public-shell';

export const metadata: Metadata = {
    title: '24/7 Browser-Native Broadcast Playout & Control Room',
    description:
        'Plan daily 24-hour rundowns, verify media assets, run live overrides and deliver clean browser playout to OBS or vMix with automatic fallback protection.',
};

const PILLARS = [
    {
        label: 'Zero Dead Air',
        value: 'Auto Fallback',
        detail: 'Named fallback carousels engage automatically whenever media stalls or a gap opens.',
    },
    {
        label: '24h Grid',
        value: 'Conflict Engine',
        detail: 'Insert-shift, replace-overlap, gap detection and drag-and-drop block scheduling.',
    },
    {
        label: 'Capture Ready',
        value: 'OBS / vMix',
        detail: 'Isolated fullscreen /output/live route with zero admin chrome and sub-2s clock sync.',
    },
    {
        label: 'Governance',
        value: 'Audited Ops',
        detail: 'Named operator sessions, preflight health checks and full mutation audit trails.',
    },
] as const;

const WORKFLOW_STEPS = [
    {
        step: '01',
        title: 'Prepare & Verify',
        detail: 'Upload MP4, WebM, images or audio beds, or register public URLs. Server-side inspection verifies duration and playability before anything touches the rundown.',
        bullets: [
            'Automatic ffprobe metadata & resolution checks',
            'Reusable data plates, city weather & guest lineups',
            'Ordered background music bed for visual blocks',
        ],
    },
    {
        step: '02',
        title: 'Program the 24h Day',
        detail: 'Start from built-in broadcast templates or drag directly on the 24-hour minimap. Resolve timing overlaps with one click and preview downstream shift impact.',
        bullets: [
            'Visual 24h minimap with click-and-drag slot creation',
            'Bulk Slide Loop Builder for scheduled & fallback loops',
            'Pre-publish health checker blocks critical errors',
        ],
    },
    {
        step: '03',
        title: 'Operate Live Signal',
        detail: 'Open the tokenized browser output on your capture machine, feed OBS or vMix, and manage breaking YouTube/HLS live overrides and lower thirds in seconds.',
        bullets: [
            'Clean fullscreen output isolated from admin UI',
            'Instant live takeover + on-air lower third chyron',
            'Real-time Master Tally Bar with countdown & drift diagnostics',
        ],
    },
] as const;

const CAPABILITIES = [
    {
        icon: CalendarDays,
        title: 'Timed 24h Rundown & Minimap',
        detail: 'Navigate dense multi-hour schedules effortlessly with Detail, Work and Overview lenses, keyboard-accessible reordering and instant gap filling.',
    },
    {
        icon: Clapperboard,
        title: 'Live Data & Graphic Plates',
        detail: 'Built-in plates for regional market opens, metals, FX, debt clocks, multi-city weather, Guest Lineup cards and clean fullscreen YouTube slides.',
    },
    {
        icon: Radio,
        title: 'Breaking Live Overrides & Lower Thirds',
        detail: 'Drop a YouTube or HLS stream on air right now or schedule it ahead. Control on-air lower third text and return smoothly to the grid when live ends.',
    },
    {
        icon: ShieldCheck,
        title: 'Deterministic Fallback Carousels',
        detail: 'Build ordered fallback sets combining graphics, promos and videos. If a remote file drops or a schedule gap occurs, viewers never see a black screen.',
    },
    {
        icon: Music,
        title: 'Smart Background Audio Bed',
        detail: 'Background music flows automatically across slides, stills and visual fallbacks, pausing seamlessly during videos, ads, promos and live segments.',
    },
    {
        icon: Activity,
        title: 'Preflight Health & Audit Trail',
        detail: 'Certify storage, environment, schedule readiness and capture drift before going live. Every broadcast-critical mutation is logged with operator identity.',
    },
] as const;

const USE_CASE_HIGHLIGHTS = [
    {
        tag: 'Markets & News',
        title: '24/7 Linear Financial Channels',
        detail: 'Combine live market-open boards, scheduled shows, breaking Reuters/HLS feeds and ambient music beds in one operator console.',
    },
    {
        tag: 'FAST & Creators',
        title: 'Always-On YouTube & FAST Streams',
        detail: 'Turn a VOD library into a structured 24/7 channel with ad breaks, promos, Previously Recorded bugs and zero-dead-air protection.',
    },
    {
        tag: 'Live Events',
        title: 'Summits, Conferences & Hybrid Studios',
        detail: 'Schedule timed sessions, rotate Guest Lineup plates between panels and hand off shifts cleanly with built-in runbooks.',
    },
] as const;

export default function HomePage() {
    return (
        <PublicShell>
            {/* Hero Section */}
            <section className="admin-grid relative overflow-hidden border-b border-line">
                <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 sm:px-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:py-24">
                    <div>
                        <div className="inline-flex items-center gap-2 rounded-full border border-info-line bg-info-soft px-3 py-1 font-technical text-[11px] font-semibold uppercase tracking-wider text-info-strong">
                            <span
                                aria-hidden="true"
                                className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent-positive"
                            />
                            24/7 Linear Browser Playout Engine
                        </div>

                        <h1 className="mt-5 font-display text-4xl font-bold leading-[1.05] tracking-tight text-ink sm:text-5xl lg:text-[3.4rem]">
                            Program the broadcast day.{' '}
                            <span className="text-accent-positive">Lock the live signal.</span>
                        </h1>

                        <p className="mt-5 max-w-xl text-base leading-7 text-muted sm:text-lg">
                            Broadcast Planner turns any browser capture machine running OBS or vMix
                            into a disciplined 24/7 master control room—complete with timed
                            rundowns, live data plates, instant live overrides and automatic
                            fallback protection.
                        </p>

                        <div className="mt-8 flex flex-wrap items-center gap-3">
                            <Link href="/admin" className="btn-primary min-h-11 px-5 text-sm">
                                Open Control Room
                                <ArrowRight size={16} aria-hidden="true" />
                            </Link>
                            <Link href="/how-to" className="btn-secondary min-h-11 px-5 text-sm">
                                Read the How-To Guide
                            </Link>
                            <Link href="/use-cases" className="btn-ghost min-h-11 px-3 text-sm">
                                Explore Use Cases
                            </Link>
                        </div>

                        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted">
                            <span className="inline-flex items-center gap-1.5">
                                <CheckCircle2
                                    size={14}
                                    className="text-success-strong"
                                    aria-hidden="true"
                                />
                                No SDI rack required
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <CheckCircle2
                                    size={14}
                                    className="text-success-strong"
                                    aria-hidden="true"
                                />
                                Clean /output/live capture route
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <CheckCircle2
                                    size={14}
                                    className="text-success-strong"
                                    aria-hidden="true"
                                />
                                EN / ES operator console
                            </span>
                        </div>
                    </div>

                    {/* Visual Differentiation Anchor: Live Control Stage Preview */}
                    <div
                        aria-label="Broadcast Planner control room preview"
                        className="surface-panel overflow-hidden border-line-strong shadow-elevated"
                    >
                        <div className="flex items-center justify-between gap-2 border-b border-line bg-panel-soft px-4 py-2.5">
                            <div className="flex items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-danger px-2.5 py-0.5 font-technical text-[10px] font-bold uppercase tracking-wider text-white shadow-tally-live">
                                    <span
                                        aria-hidden="true"
                                        className="h-1.5 w-1.5 animate-pulse rounded-full bg-white"
                                    />
                                    ON AIR
                                </span>
                                <span className="font-technical text-xs font-semibold text-info-strong">
                                    14:32:18 SF
                                </span>
                            </div>
                            <span className="rounded border border-success-line bg-success-soft px-2 py-0.5 font-technical text-[10px] font-semibold text-success-strong">
                                FALLBACK READY
                            </span>
                        </div>

                        <div className="border-b border-line bg-panel p-5">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <p className="technical-label text-[10px] text-muted">
                                        PGM OUT · VIDEO_FILE · 1080P60
                                    </p>
                                    <p className="mt-1.5 font-display text-xl font-semibold text-ink">
                                        Market Close Special — Episode 42
                                    </p>
                                </div>
                                <span className="rounded border border-line bg-surface px-2 py-1 font-technical text-xs text-info-strong">
                                    -12:42
                                </span>
                            </div>
                            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-surface">
                                <div className="h-full w-[68%] bg-danger" />
                            </div>
                            <div className="mt-2 flex items-center justify-between font-technical text-[11px] text-muted">
                                <span>00:27:18 elapsed</span>
                                <span>00:40:00 total</span>
                            </div>
                        </div>

                        <div className="divide-y divide-line bg-surface text-xs">
                            <PreviewRow
                                time="14:45 SF"
                                title="US Market Open Board"
                                tag="SLIDE"
                                tagTone="creative"
                                duration="00:01:30"
                                status="Ready"
                            />
                            <PreviewRow
                                time="14:46 SF"
                                title="Sponsor Spot — Q4 Launch"
                                tag="AD"
                                tagTone="warn"
                                duration="00:00:30"
                                status="Ready"
                            />
                            <PreviewRow
                                time="14:47 SF"
                                title="Breaking Press Conference"
                                tag="LIVE"
                                tagTone="danger"
                                duration="01:00:00"
                                status="Armed"
                            />
                            <PreviewRow
                                time="15:47 SF"
                                title="Global Fallback Carousel"
                                tag="FALLBACK"
                                tagTone="success"
                                duration="AUTO"
                                status="Protected"
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* Operational Pillars */}
            <section className="border-b border-line bg-panel-soft">
                <div className="mx-auto grid max-w-6xl gap-4 px-5 py-8 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
                    {PILLARS.map((pillar) => (
                        <div
                            key={pillar.label}
                            className="surface-card p-4"
                        >
                            <p className="technical-label text-[10px] text-accent-positive">
                                {pillar.label}
                            </p>
                            <p className="mt-1.5 font-display text-lg font-semibold text-ink">
                                {pillar.value}
                            </p>
                            <p className="mt-1.5 text-xs leading-5 text-muted">{pillar.detail}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* 3-Step Workflow */}
            <section className="border-b border-line py-16 sm:py-20">
                <div className="mx-auto max-w-6xl px-5 sm:px-6">
                    <div className="max-w-2xl">
                        <p className="eyebrow text-accent-positive">Operator workflow</p>
                        <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                            From raw media to 24/7 linear air in three modes.
                        </h2>
                        <p className="mt-3 text-base leading-7 text-muted">
                            Every screen in Broadcast Planner maps directly to how broadcast teams
                            actually prepare, schedule and run live transmissions.
                        </p>
                    </div>

                    <div className="mt-10 grid gap-5 lg:grid-cols-3">
                        {WORKFLOW_STEPS.map((item) => (
                            <article
                                key={item.step}
                                className="surface-panel flex flex-col justify-between p-6"
                            >
                                <div>
                                    <span className="inline-flex h-8 w-10 items-center justify-center rounded-md border border-info-line bg-info-soft font-technical text-xs font-bold text-info-strong">
                                        {item.step}
                                    </span>
                                    <h3 className="mt-4 font-display text-xl font-semibold text-ink">
                                        {item.title}
                                    </h3>
                                    <p className="mt-2 text-sm leading-6 text-muted">
                                        {item.detail}
                                    </p>
                                </div>
                                <ul className="mt-5 grid gap-2 border-t border-line pt-4 text-xs text-ink/85">
                                    {item.bullets.map((bullet) => (
                                        <li key={bullet} className="flex items-start gap-2">
                                            <CheckCircle2
                                                size={14}
                                                className="mt-0.5 shrink-0 text-success-strong"
                                                aria-hidden="true"
                                            />
                                            <span>{bullet}</span>
                                        </li>
                                    ))}
                                </ul>
                            </article>
                        ))}
                    </div>

                    <div className="mt-8">
                        <Link href="/how-to" className="btn-secondary">
                            Walk through the full step-by-step How-To guide
                            <ArrowRight size={15} aria-hidden="true" />
                        </Link>
                    </div>
                </div>
            </section>

            {/* Capabilities Grid */}
            <section className="border-b border-line bg-panel-soft py-16 sm:py-20">
                <div className="mx-auto max-w-6xl px-5 sm:px-6">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                        <div className="max-w-2xl">
                            <p className="eyebrow text-accent-positive">Built for live pressure</p>
                            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                                Master control precision without legacy rack complexity.
                            </h2>
                        </div>
                        <Link href="/about" className="btn-ghost text-xs">
                            Architecture & philosophy
                            <ArrowRight size={14} aria-hidden="true" />
                        </Link>
                    </div>

                    <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {CAPABILITIES.map(({ icon: Icon, title, detail }) => (
                            <article
                                key={title}
                                className="surface-card p-5 transition-colors hover:border-line-strong"
                            >
                                <span className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-line bg-panel-soft text-accent-positive">
                                    <Icon size={19} aria-hidden="true" />
                                </span>
                                <h3 className="mt-4 font-display text-lg font-semibold text-ink">
                                    {title}
                                </h3>
                                <p className="mt-2 text-sm leading-6 text-muted">{detail}</p>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            {/* Use Cases Preview */}
            <section className="border-b border-line py-16 sm:py-20">
                <div className="mx-auto max-w-6xl px-5 sm:px-6">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                        <div className="max-w-2xl">
                            <p className="eyebrow text-accent-positive">Use cases</p>
                            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                                Designed for channels that cannot afford black frames.
                            </h2>
                        </div>
                        <Link href="/use-cases" className="btn-secondary text-xs">
                            View all 6 use cases
                            <ArrowRight size={14} aria-hidden="true" />
                        </Link>
                    </div>

                    <div className="mt-10 grid gap-5 lg:grid-cols-3">
                        {USE_CASE_HIGHLIGHTS.map((item) => (
                            <Link
                                key={item.title}
                                href="/use-cases"
                                className="surface-panel group flex flex-col justify-between p-5 transition-colors hover:border-line-strong hover:bg-surface-high"
                            >
                                <div>
                                    <span className="technical-label rounded border border-line bg-panel-soft px-2 py-0.5 text-[10px] text-accent-positive">
                                        {item.tag}
                                    </span>
                                    <h3 className="mt-4 font-display text-xl font-semibold text-ink">
                                        {item.title}
                                    </h3>
                                    <p className="mt-2 text-sm leading-6 text-muted">
                                        {item.detail}
                                    </p>
                                </div>
                                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-accent-positive">
                                    See blueprint
                                    <ArrowRight
                                        size={13}
                                        aria-hidden="true"
                                        className="transition-transform group-hover:translate-x-0.5"
                                    />
                                </span>
                            </Link>
                        ))}
                    </div>
                </div>
            </section>

            {/* Quick Links & Final CTA */}
            <section className="py-16 sm:py-20">
                <div className="mx-auto max-w-6xl px-5 sm:px-6">
                    <div className="surface-panel relative overflow-hidden border-info-line p-8 sm:p-10">
                        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_auto]">
                            <div className="max-w-2xl">
                                <p className="eyebrow text-accent-positive">Ready for air</p>
                                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
                                    Launch your control room or read the full FAQ.
                                </h2>
                                <p className="mt-3 text-sm leading-6 text-muted sm:text-base">
                                    Sign in with your operator handle to program today&apos;s
                                    rundown, verify media health and grab your OBS/vMix browser
                                    capture URL.
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-3">
                                <Link href="/admin" className="btn-primary min-h-11 px-5">
                                    <MonitorPlay size={16} aria-hidden="true" />
                                    Open Control Room
                                </Link>
                                <Link href="/faq" className="btn-secondary min-h-11 px-5">
                                    Browse FAQ
                                </Link>
                            </div>
                        </div>

                        <div className="mt-8 grid gap-3 border-t border-line pt-6 text-xs text-muted sm:grid-cols-2 lg:grid-cols-4">
                            <span className="inline-flex items-center gap-2">
                                <Clock size={14} className="text-accent-positive" />
                                Sub-2s playout clock sync
                            </span>
                            <span className="inline-flex items-center gap-2">
                                <Layers size={14} className="text-creative-strong" />
                                Scheduled overlays & bugs
                            </span>
                            <span className="inline-flex items-center gap-2">
                                <SlidersHorizontal size={14} className="text-warn-strong" />
                                ⌘K keyboard navigation
                            </span>
                            <span className="inline-flex items-center gap-2">
                                <Zap size={14} className="text-success-strong" />
                                Atomic rollback releases
                            </span>
                        </div>
                    </div>
                </div>
            </section>
        </PublicShell>
    );
}

function PreviewRow({
    time,
    title,
    tag,
    tagTone,
    duration,
    status,
}: {
    time: string;
    title: string;
    tag: string;
    tagTone: 'creative' | 'warn' | 'danger' | 'success';
    duration: string;
    status: string;
}) {
    const tagClasses =
        tagTone === 'creative'
            ? 'border-creative-line bg-creative-soft text-creative-strong'
            : tagTone === 'warn'
              ? 'border-warn-line bg-warn-soft text-warn-strong'
              : tagTone === 'danger'
                ? 'border-danger-line bg-danger-soft text-danger-strong'
                : 'border-success-line bg-success-soft text-success-strong';

    return (
        <div className="grid grid-cols-[72px_minmax(0,1fr)_64px] items-center gap-2.5 px-4 py-2.5 sm:grid-cols-[76px_minmax(0,1fr)_72px_72px]">
            <span className="font-technical font-semibold text-muted">{time}</span>
            <span className="flex min-w-0 items-center gap-2">
                <span className="truncate font-semibold text-ink">{title}</span>
                <span
                    className={`shrink-0 rounded border px-1.5 py-0.5 font-technical text-[9px] font-bold ${tagClasses}`}
                >
                    {tag}
                </span>
            </span>
            <span className="hidden text-right font-technical text-muted sm:inline">
                {duration}
            </span>
            <span className="text-right font-technical text-[11px] text-success-strong">
                {status}
            </span>
        </div>
    );
}
