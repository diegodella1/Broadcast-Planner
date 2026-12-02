import {
    ArrowRight,
    Building2,
    CheckCircle2,
    Globe2,
    Mic2,
    Radio,
    TrendingUp,
    Tv,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { PublicShell } from '@/components/public/public-shell';

export const metadata: Metadata = {
    title: 'Use Cases',
    description:
        'Real-world 24/7 linear broadcast blueprints: financial networks, newsrooms, FAST & YouTube streams, conferences, podcast studios and digital signage.',
};

const USE_CASES = [
    {
        icon: TrendingUp,
        sector: 'Financial & Markets TV',
        title: '24/7 Markets & Macro Linear Channels',
        summary:
            'Run continuous market-open boards, scheduled analyst shows and breaking news feeds from one synchronized control room.',
        workflow: [
            'Schedule regional market-open plates (US, UK, Japan, China, Saudi), metals, FX and national debt clocks between flagship shows.',
            'Attach an ordered background music bed that automatically plays over live data plates and pauses when recorded shows start.',
            'Trigger a Reuters HLS/RTMP or YouTube breaking stream override whenever market-moving events hit.',
        ],
        features: [
            'Market Data Plates',
            'Reuters Live Override',
            'Auto Audio Bed',
            'Fallback Carousels',
        ],
    },
    {
        icon: Radio,
        sector: 'Newsrooms & Live Desks',
        title: 'Breaking Live Coverage with Instant Return to Grid',
        summary:
            'Cut into scheduled programming within seconds for press briefings or field reporters—and drop right back onto the timed rundown afterward.',
        workflow: [
            'Use the dedicated /live Console to push a YouTube or HLS live feed immediately or schedule it for an upcoming timestamp.',
            'Preview and toggle on-air Lower Third chyrons live while the override is active.',
            'Hit End Live (protected by confirmation modal) to restore the scheduled rundown or fallback carousel automatically.',
        ],
        features: [
            'Live Console (/live)',
            'Lower Third Chyron',
            'Impact Preview',
            'Operator Audit Log',
        ],
    },
    {
        icon: Tv,
        sector: 'FAST & Creator Networks',
        title: 'Always-On 24/7 YouTube, Twitch & FAST Streams',
        summary:
            'Transform an existing catalog of shows, episodes and promos into a structured linear TV channel captured cleanly by OBS or vMix.',
        workflow: [
            'Ingest MP4/WebM episodes or register verified public media URLs in Asset Library with automatic duration detection.',
            'Use day templates and the 24-hour minimap to alternate shows, 30s–5m ad breaks and promos without overlaps.',
            'Enable the "Previously Recorded" corner bug on taped episodes and arm a multi-card fallback loop for unattended overnight runs.',
        ],
        features: [
            'Day Templates',
            'Previously Recorded Bug',
            '5-Min Ad Guardrail',
            'Unattended Fallback',
        ],
    },
    {
        icon: Globe2,
        sector: 'Events & Summits',
        title: 'Multi-Track Conferences & Hybrid Broadcasts',
        summary:
            'Keep virtual attendees engaged between keynotes with timed sponsor bumpers, speaker lineup rotations and shift runbooks.',
        workflow: [
            'Create Guest records with photos, roles and programs, then assemble session-specific Guest Lineup plates (9s automatic rotation).',
            'Map every keynote, Q&A and break onto the timed rundown using Detail and Work zoom lenses.',
            'Run the built-in Go-Live Drill and daily Runbook checklist during preflight and operator handoff.',
        ],
        features: [
            'Guest Lineup Plates',
            'Daily Runbooks',
            'Go-Live Certification',
            'Clean Preview URLs',
        ],
    },
    {
        icon: Mic2,
        sector: 'Podcast & Studio Networks',
        title: 'Syndicated Video Podcast Linear Programming',
        summary:
            'Program multi-show networks across time zones with predictable clocks, automated promos and zero manual playlist babysitting.',
        workflow: [
            'Filter ready content by show name inside the Block Editor drawer to assemble daily blocks quickly.',
            'Use the Insert-Shift conflict resolver ("Make room") to drop in a breaking episode and ripple downstream slots cleanly.',
            'Issue named operator logins so producers and night-shift engineers leave an auditable trail of every edit.',
        ],
        features: [
            'Show Filtering',
            'Insert-Shift Resolver',
            'Named Operators',
            'Drag-and-Drop Queue',
        ],
    },
    {
        icon: Building2,
        sector: 'Signage & Venues',
        title: 'Multi-City Weather, Info Loops & Ambient Channels',
        summary:
            'Power lobby screens, trading floors and studio walls with live weather plates, fullscreen YouTube cameras and ambient audio.',
        workflow: [
            'Create city-specific Weather plates (Buenos Aires, Miami, New York, Madrid, etc.) and fullscreen YouTube Earthcam slides.',
            'Assemble ordered loops in the Loop Builder and set them as either timed schedule blocks or the global fallback carousel.',
            'Monitor playback uptime, clock skew and storage health remotely from /admin/health.',
        ],
        features: [
            'Multi-City Weather',
            'YouTube Video Slides',
            'Loop Builder',
            'Remote Health Monitor',
        ],
    },
] as const;

export default function UseCasesPage() {
    return (
        <PublicShell>
            <section className="admin-grid border-b border-line py-16 sm:py-20">
                <div className="mx-auto max-w-4xl px-5 sm:px-6">
                    <p className="eyebrow text-accent-positive">Use cases</p>
                    <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
                        Six real broadcast workflows running on one control room.
                    </h1>
                    <p className="mt-5 text-base leading-8 text-muted sm:text-lg">
                        Whether you operate a 24/7 financial channel, a breaking news desk or an
                        always-on creator stream, Broadcast Planner adapts to your programming clock
                        while enforcing zero-dead-air discipline.
                    </p>
                </div>
            </section>

            <section className="py-16">
                <div className="mx-auto grid max-w-6xl gap-6 px-5 sm:px-6 lg:grid-cols-2">
                    {USE_CASES.map(({ icon: Icon, sector, title, summary, workflow, features }) => (
                        <article
                            key={title}
                            className="surface-panel flex flex-col justify-between p-6"
                        >
                            <div>
                                <div className="flex items-center justify-between gap-3">
                                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-line bg-panel-soft text-accent-positive">
                                        <Icon size={19} aria-hidden="true" />
                                    </span>
                                    <span className="technical-label rounded border border-line bg-panel-soft px-2.5 py-1 text-[10px] text-muted">
                                        {sector}
                                    </span>
                                </div>

                                <h2 className="mt-4 font-display text-2xl font-semibold text-ink">
                                    {title}
                                </h2>
                                <p className="mt-2 text-sm leading-6 text-muted">{summary}</p>

                                <div className="mt-5 border-t border-line pt-4">
                                    <p className="technical-label text-[10px] text-accent-positive">
                                        Workflow blueprint
                                    </p>
                                    <ul className="mt-2.5 grid gap-2.5 text-sm leading-6 text-ink/85">
                                        {workflow.map((step) => (
                                            <li key={step} className="flex items-start gap-2">
                                                <CheckCircle2
                                                    size={15}
                                                    className="mt-1 shrink-0 text-success-strong"
                                                    aria-hidden="true"
                                                />
                                                <span>{step}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>

                            <div className="mt-5 flex flex-wrap gap-1.5 border-t border-line pt-4">
                                {features.map((feature) => (
                                    <span
                                        key={feature}
                                        className="rounded-md border border-line bg-panel-soft px-2.5 py-1 font-technical text-[11px] text-muted"
                                    >
                                        {feature}
                                    </span>
                                ))}
                            </div>
                        </article>
                    ))}
                </div>
            </section>

            <section className="border-t border-line bg-panel-soft py-14">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-5 sm:px-6">
                    <div>
                        <h2 className="font-display text-2xl font-bold text-ink">
                            Ready to build your first broadcast day?
                        </h2>
                        <p className="mt-1 text-sm text-muted">
                            Follow the 6-step setup playbook or jump straight into the control room.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <Link href="/how-to" className="btn-secondary">
                            Read How-To Guide
                        </Link>
                        <Link href="/admin" className="btn-primary">
                            Open Control Room
                            <ArrowRight size={15} aria-hidden="true" />
                        </Link>
                    </div>
                </div>
            </section>
        </PublicShell>
    );
}
