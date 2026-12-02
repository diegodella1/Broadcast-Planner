import {
    ArrowRight,
    CheckCircle2,
    Cpu,
    Eye,
    Layers,
    RadioTower,
    ShieldCheck,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { PublicShell } from '@/components/public/public-shell';

export const metadata: Metadata = {
    title: 'About',
    description:
        'Why Broadcast Planner exists: bringing disciplined 24/7 master control room workflows to modern browser-based OBS and vMix broadcasts.',
};

const PRINCIPLES = [
    {
        icon: ShieldCheck,
        title: 'Zero silent wrong output',
        detail: 'Production playout never guesses or substitutes mock demo schedules. Every asset is verified server-side, and deterministic fallback carousels protect air time automatically.',
    },
    {
        icon: Eye,
        title: 'Signal state over decorative UI',
        detail: 'Operators under live pressure need instant answers: what is on air right now, how many seconds remain, what plays next, and whether fallback is armed. Nothing competes with tally clarity.',
    },
    {
        icon: Layers,
        title: 'Strict output isolation',
        detail: 'The capture surface at /output/live is structurally isolated from the admin console. No navigation bars, no operator dialogs, and no debug chrome leak into your OBS or vMix scene unless explicitly requested.',
    },
    {
        icon: Cpu,
        title: 'Modern web stack, broadcast discipline',
        detail: 'Built on Next.js App Router, server-side ffprobe inspection, edge-ready storage and single-tenant operator auditing—so lean teams can run reliable 24/7 channels without legacy SDI hardware.',
    },
] as const;

const ARCHITECTURE_ITEMS = [
    {
        layer: 'Control Console (/admin/* & /live)',
        detail: 'Role-authenticated workspace for media intake, 24-hour timeline planning, slide templates, guest lineups, runbooks, health checks and instant live overrides.',
    },
    {
        layer: 'Playout Engine (/output/live)',
        detail: 'Token-protected fullscreen browser renderer driven by server time, media state machine, drift correction, background music ducking and automatic fallback recovery.',
    },
    {
        layer: 'Verification & Audit Layer',
        detail: 'Server-side ffprobe metadata refresh, database-backed no-overlap invariants, preflight health checks and full audit logging of every broadcast-affecting mutation.',
    },
] as const;

export default function AboutPage() {
    return (
        <PublicShell>
            <section className="admin-grid border-b border-line py-16 sm:py-20">
                <div className="mx-auto max-w-4xl px-5 sm:px-6">
                    <p className="eyebrow text-accent-positive">About Broadcast Planner</p>
                    <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
                        Master control discipline, built for browser-native channels.
                    </h1>
                    <p className="mt-5 text-base leading-8 text-muted sm:text-lg">
                        Modern digital channels, financial networks, creator studios and live event
                        teams used to face an ugly tradeoff: stitch together fragile playlist
                        scripts in OBS, or spend six figures on legacy broadcast playout racks.
                        Broadcast Planner bridges that gap with a focused, operator-first control
                        room engineered for 24/7 reliability.
                    </p>
                </div>
            </section>

            <section className="border-b border-line py-16">
                <div className="mx-auto max-w-6xl px-5 sm:px-6">
                    <div className="max-w-2xl">
                        <p className="eyebrow text-accent-positive">Design philosophy</p>
                        <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
                            Four rules that guide every release.
                        </h2>
                    </div>

                    <div className="mt-8 grid gap-5 md:grid-cols-2">
                        {PRINCIPLES.map(({ icon: Icon, title, detail }) => (
                            <article key={title} className="surface-panel p-6">
                                <span className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-line bg-panel-soft text-accent-positive">
                                    <Icon size={19} aria-hidden="true" />
                                </span>
                                <h3 className="mt-4 font-display text-xl font-semibold text-ink">
                                    {title}
                                </h3>
                                <p className="mt-2 text-sm leading-6 text-muted">{detail}</p>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            <section className="border-b border-line bg-panel-soft py-16">
                <div className="mx-auto max-w-6xl px-5 sm:px-6">
                    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
                        <div>
                            <p className="eyebrow text-accent-positive">Architecture</p>
                            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
                                Three cleanly separated layers.
                            </h2>
                            <p className="mt-3 text-sm leading-7 text-muted">
                                Keeping planning, playout and verification decoupled ensures that an
                                editorial change in the admin panel never breaks an active capture
                                session—and any failing upstream media triggers safe fallback within
                                seconds.
                            </p>
                            <ul className="mt-5 grid gap-2.5 text-sm text-ink/90">
                                <li className="flex items-center gap-2">
                                    <CheckCircle2
                                        size={15}
                                        className="text-success-strong"
                                        aria-hidden="true"
                                    />
                                    Zero admin HTML/CSS leaked to /output/*
                                </li>
                                <li className="flex items-center gap-2">
                                    <CheckCircle2
                                        size={15}
                                        className="text-success-strong"
                                        aria-hidden="true"
                                    />
                                    CSRF-protected mutations & named operator audit logs
                                </li>
                                <li className="flex items-center gap-2">
                                    <CheckCircle2
                                        size={15}
                                        className="text-success-strong"
                                        aria-hidden="true"
                                    />
                                    Automated read-only smoke verification on every deploy
                                </li>
                            </ul>
                        </div>

                        <div className="grid gap-4">
                            {ARCHITECTURE_ITEMS.map((item) => (
                                <div key={item.layer} className="surface-card p-5">
                                    <div className="flex items-center gap-2">
                                        <RadioTower
                                            size={15}
                                            className="text-accent-positive"
                                            aria-hidden="true"
                                        />
                                        <h3 className="font-display text-base font-semibold text-ink">
                                            {item.layer}
                                        </h3>
                                    </div>
                                    <p className="mt-2 text-sm leading-6 text-muted">
                                        {item.detail}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            <section className="py-16">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-5 sm:px-6">
                    <div>
                        <h2 className="font-display text-2xl font-bold text-ink">
                            See how teams put Broadcast Planner on air.
                        </h2>
                        <p className="mt-1 text-sm text-muted">
                            Explore real channel blueprints or walk through the operator setup
                            playbook.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <Link href="/use-cases" className="btn-secondary">
                            Explore Use Cases
                        </Link>
                        <Link href="/how-to" className="btn-primary">
                            Read How-To Guide
                            <ArrowRight size={15} aria-hidden="true" />
                        </Link>
                    </div>
                </div>
            </section>
        </PublicShell>
    );
}
