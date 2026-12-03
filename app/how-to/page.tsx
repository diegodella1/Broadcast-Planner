import {
    ArrowRight,
    CalendarDays,
    Clapperboard,
    Keyboard,
    MonitorPlay,
    Radio,
    ShieldCheck,
    UploadCloud,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { PublicShell } from '@/components/public/public-shell';

export const metadata: Metadata = {
    title: 'How-To Guide',
    description:
        'Step-by-step operator playbook for Broadcast Planner: ingest media, configure plates, build a 24-hour rundown, arm fallback loops and capture output in OBS or vMix.',
};

const CHAPTERS = [
    {
        id: 'step-1',
        number: '01',
        icon: UploadCloud,
        title: 'Ingest & verify your media assets',
        route: '/admin/assets',
        summary:
            'Every playable item starts in the Asset Library. Broadcast Planner validates media server-side before allowing it on the active rundown.',
        steps: [
            'Open Asset Library and click "Ingest media" in the top right to open the slide-over intake drawer.',
            'Choose "Upload file" for local MP4, WebM, images or MP3s (up to 95 MB), or "Public URL" to register a remote hosted stream/video.',
            'Inspect the asset in the right-hand Asset Inspector: confirm the real preview plays, duration was detected, and the status pill reads Ready.',
            'Assets marked Needs review are intentionally blocked from live scheduling until fixed or refreshed.',
        ],
        tip: 'Use the Refresh Metadata button on Public URL assets anytime a remote file is replaced at the same URL—existing scheduled blocks remain protected.',
    },
    {
        id: 'step-2',
        number: '02',
        icon: Clapperboard,
        title: 'Set up graphic plates, guests & background music',
        route: '/admin/slides',
        summary:
            'Initialize dynamic data plates and an ordered audio bed so non-video segments look and sound broadcast-ready.',
        steps: [
            'In Graphics & Plates (/admin/slides), click "Create missing plates" once to initialize supported templates (Markets, Metals, FX, Debt, Market Opens, Weather, Guest Lineup).',
            'Add city-specific Weather plates or fullscreen YouTube slides (1x or 1.25x zoom) using the collapsible creation panels.',
            'In Guests (/admin/guests), add speakers with photos and assemble reusable Guest Lineup plates.',
            'In Music Bed (/admin/music), upload MP3 tracks and set their playlist order. Music automatically plays under slides, images and fallback loops, and pauses during videos or live streams.',
        ],
        tip: 'Click Preview on any plate to open its exact 1080p playout render in a new tab before putting it on a schedule.',
    },
    {
        id: 'step-3',
        number: '03',
        icon: CalendarDays,
        title: 'Build and verify a 24-hour rundown',
        route: '/admin/calendar',
        summary:
            'Daily programming is the single source of truth for browser playout. Use templates or direct minimap interaction to fill the day.',
        steps: [
            'Open Calendar (/admin/calendar) and click any date—or click "Today’s Rundown" directly from the sidebar.',
            'If the day does not exist yet, initialize it from a built-in clock template or start with an empty day.',
            'Click "+ Add Block" or click/drag directly on the 24-hour minimap (with live time crosshair) to prefill start time and duration.',
            'When a timing overlap occurs, pick a resolution policy inside the Block Editor: Make room (insert-shift), Start after conflict, or Replace overlap.',
            'Once critical issues read 0, switch the Day Status bar at the top from Draft → Ready → Active.',
        ],
        tip: 'Use Detail, Work and Overview zoom controls plus the "Now" and "Next gap" shortcuts to inspect tight 30-second ad breaks without losing sight of the full 24h day.',
    },
    {
        id: 'step-4',
        number: '04',
        icon: ShieldCheck,
        title: 'Arm fallback protection (continuity protection)',
        route: '/admin/slides',
        summary:
            'Always keep at least one active Fallback Carousel or ready fallback video so bad URLs or open gaps have a prepared backup.',
        steps: [
            'Open Fallback Sets at the top of Graphics & Plates (or the Loop Builder inside Today’s Rundown).',
            'Add ready slides and promo/ad videos in any order—including repeats—and set per-card durations.',
            'Save the named set and mark it Active. Confirm the Master Tally Bar at the top shows your active fallback name instead of "Missing".',
        ],
        tip: 'If a scheduled MP4 stalls or errors mid-air, the output renderer’s media state machine switches to your active fallback automatically without operator intervention.',
    },
    {
        id: 'step-5',
        number: '05',
        icon: MonitorPlay,
        title: 'Connect OBS or vMix to Browser Output',
        route: '/admin/output',
        summary: 'Capture the dedicated fullscreen output route cleanly on your encoding machine.',
        steps: [
            'Open Output Control (/admin/output) and click "Copy OBS URL" (or "Open output page") to get the tokenized /output/live capture link.',
            'Open that URL in your capture browser or OBS Browser Source (1920×1080 recommended) and click "Start Output" once to unlock browser audio autoplay.',
            'Run the Go-Live Certification Drill on /admin/health: verify video + audio in OBS/vMix, test a mid-video reload, and confirm Debug View reports drift under 2 seconds.',
        ],
        tip: 'Keep Debug View strictly for operator diagnostics—always feed the clean /output/live URL to your public encoder.',
    },
    {
        id: 'step-6',
        number: '06',
        icon: Radio,
        title: 'Run breaking live overrides & shift handoff',
        route: '/live',
        summary: 'Take over air time for live streams without rewriting your entire daily rundown.',
        steps: [
            'Open Live Console (/live) from the Control Room sidebar or ⌘K palette.',
            'Choose Now or Later, paste a YouTube or HLS (.m3u8) URL, review the affected-blocks warning, and click "Send live now".',
            'While live is active, use the Lower Third panel to preview text and toggle the on-air chyron.',
            'When the live segment wraps, click "End live" and confirm in the dialog to resume the scheduled rundown seamlessly.',
            'Review Audit Trail (/admin/audit) and Runbook (/admin/runbook) during operator shift handoffs.',
        ],
        tip: 'Need an emergency full stop? Use Stop Broadcast in /admin/output—protected by a confirmation modal—to clear overrides and move the day back to Ready.',
    },
] as const;

const SHORTCUTS = [
    { keys: '⌘K / Ctrl+K', action: 'Open Quick Navigation Command Palette from anywhere' },
    { keys: 'Esc', action: 'Close active Block Editor drawer, Ingest drawer or dialog' },
    { keys: '↑ / ↓ + Enter', action: 'Navigate and jump inside Command Palette' },
    { keys: 'Tab / Shift+Tab', action: 'Cycle focus safely inside modal drawers and dialogs' },
] as const;

export default function HowToPage() {
    return (
        <PublicShell>
            <section className="admin-grid border-b border-line py-16 sm:py-20">
                <div className="mx-auto max-w-4xl px-5 sm:px-6">
                    <p className="eyebrow text-accent-positive">How-To Playbook</p>
                    <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
                        Go from zero to 24/7 linear air in six steps.
                    </h1>
                    <p className="mt-5 text-base leading-8 text-muted sm:text-lg">
                        A practical operator manual covering media intake, plate setup, 24-hour
                        rundowns, fallback safety, OBS/vMix capture certification and live
                        overrides.
                    </p>
                </div>
            </section>

            <section className="py-14">
                <div className="mx-auto grid max-w-6xl gap-8 px-5 sm:px-6 lg:grid-cols-[240px_minmax(0,1fr)]">
                    {/* Sticky Table of Contents */}
                    <aside className="hidden lg:block">
                        <div className="sticky top-24 grid gap-4">
                            <div className="surface-panel p-4">
                                <p className="technical-label text-[10px] text-muted">
                                    Playbook steps
                                </p>
                                <nav aria-label="How-to sections" className="mt-3 grid gap-1">
                                    {CHAPTERS.map((chapter) => (
                                        <a
                                            key={chapter.id}
                                            href={`#${chapter.id}`}
                                            className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium text-muted hover:bg-surface-high hover:text-ink"
                                        >
                                            <span className="font-technical text-[10px] text-accent-positive">
                                                {chapter.number}
                                            </span>
                                            <span className="truncate">{chapter.title}</span>
                                        </a>
                                    ))}
                                </nav>
                            </div>

                            <div className="surface-panel p-4">
                                <p className="technical-label flex items-center gap-1.5 text-[10px] text-muted">
                                    <Keyboard size={12} aria-hidden="true" />
                                    Shortcuts
                                </p>
                                <dl className="mt-3 grid gap-2.5 text-xs">
                                    {SHORTCUTS.map((item) => (
                                        <div key={item.keys}>
                                            <dt className="font-technical text-[11px] font-semibold text-info-strong">
                                                {item.keys}
                                            </dt>
                                            <dd className="mt-0.5 text-muted">{item.action}</dd>
                                        </div>
                                    ))}
                                </dl>
                            </div>
                        </div>
                    </aside>

                    {/* Chapters */}
                    <div className="grid gap-6">
                        {CHAPTERS.map(
                            ({ id, number, icon: Icon, title, route, summary, steps, tip }) => (
                                <article
                                    key={id}
                                    id={id}
                                    className="surface-panel scroll-mt-24 p-6"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div className="flex items-center gap-3">
                                            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-info-line bg-info-soft text-accent-positive">
                                                <Icon size={19} aria-hidden="true" />
                                            </span>
                                            <div>
                                                <p className="technical-label text-[10px] text-accent-positive">
                                                    Step {number}
                                                </p>
                                                <h2 className="mt-0.5 font-display text-xl font-semibold text-ink sm:text-2xl">
                                                    {title}
                                                </h2>
                                            </div>
                                        </div>
                                        <Link
                                            href={route}
                                            className="btn-secondary min-h-8 px-2.5 font-technical text-xs"
                                        >
                                            {route}
                                            <ArrowRight size={13} aria-hidden="true" />
                                        </Link>
                                    </div>

                                    <p className="mt-3 text-sm leading-6 text-muted">{summary}</p>

                                    <ol className="mt-4 grid gap-2.5">
                                        {steps.map((step, index) => (
                                            <li
                                                key={step}
                                                className="flex gap-3 rounded-lg border border-line bg-panel-soft p-3.5 text-sm leading-6 text-ink/90"
                                            >
                                                <span className="grid h-6 w-6 shrink-0 place-items-center rounded border border-line-strong bg-surface font-technical text-xs font-bold text-info-strong">
                                                    {index + 1}
                                                </span>
                                                <span>{step}</span>
                                            </li>
                                        ))}
                                    </ol>

                                    <div className="mt-4 rounded-lg border border-info-line bg-info-soft px-4 py-3 text-xs leading-5 text-info-strong">
                                        <strong className="uppercase tracking-wider">
                                            Operator tip:{' '}
                                        </strong>
                                        <span className="text-ink/90">{tip}</span>
                                    </div>
                                </article>
                            ),
                        )}
                    </div>
                </div>
            </section>
        </PublicShell>
    );
}
