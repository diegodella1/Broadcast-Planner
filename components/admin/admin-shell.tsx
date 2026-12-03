import { CircleUserRound, ExternalLink, Globe, LogOut, Radio, Tv } from 'lucide-react';
import { headers } from 'next/headers';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import { AdminNav, type AdminNavLabels } from '@/components/admin/admin-nav';
import { CommandPaletteTrigger, LiveTallyBar } from '@/components/admin/live-tally-bar';
import { LocaleSwitcher } from '@/components/admin/locale-switcher';
import { WorkspaceTabs } from '@/components/admin/workspace-tabs';
import { Suspense } from 'react';
import { getBroadcastStatus } from '@/lib/admin/broadcast-status';
import { requireAdmin, revokeCurrentOperatorSession, safeAdminReturnTo } from '@/lib/auth/auth';
import { liveOutputHref } from '@/lib/auth/output-auth';
import { PRODUCT_DESCRIPTOR, PRODUCT_NAME } from '@/lib/brand';
import {
    isoDateInTimezone,
    PLAYOUT_TIMEZONE,
    secondsSinceMidnightInTimezone,
} from '@/lib/helpers/time';

import type { ReactNode } from 'react';

export async function AdminShell({
    title,
    description,
    actions,
    children,
}: {
    title: string;
    description?: string;
    actions?: ReactNode;
    children: ReactNode;
}) {
    const requestHeaders = await headers();
    const returnTo = safeAdminReturnTo(requestHeaders.get('x-broadcast-planner-current-path'));
    const session = await requireAdmin().catch((error) => {
        if (error instanceof Error && error.message === 'Unauthorized') {
            redirect(`/admin/login?return_to=${encodeURIComponent(returnTo)}`);
        }
        throw error;
    });
    const [status, tNav, tShell] = await Promise.all([
        getBroadcastStatus(),
        getTranslations('nav'),
        getTranslations('shell'),
    ]);
    const today = isoDateInTimezone(new Date(), PLAYOUT_TIMEZONE);
    const serverSeconds = secondsSinceMidnightInTimezone(new Date(), PLAYOUT_TIMEZONE);

    const navLabels: AdminNavLabels = {
        groups: {
            controlRoom: tNav('groups.controlRoom'),
            programming: tNav('groups.programming'),
            library: tNav('groups.library'),
            operations: tNav('groups.operations'),
        },
        cockpit: tNav('cockpit'),
        todayRundown: tNav('todayRundown'),
        calendar: tNav('calendar'),
        assets: tNav('assets'),
        slides: tNav('slides'),
        guests: tNav('guests'),
        music: tNav('music'),
        settings: tNav('settings'),
        output: tNav('output'),
        liveConsole: tNav('liveConsole'),
        health: tNav('health'),
        runbook: tNav('runbook'),
        audit: tNav('audit'),
        operations: tNav('operations'),
        menu: tShell('menu'),
    };

    const tallyLabels = {
        onAir: tShell('onAir'),
        standby: tShell('standby'),
        now: tShell('now'),
        next: tShell('next'),
        fallback: tShell('fallback'),
        health: tShell('health'),
        day: tShell('day'),
        nothingScheduled: tShell('nothingScheduled'),
        statusUnavailable: tShell('statusUnavailable'),
        noNextBlock: tShell('noNextBlock'),
        missing: tShell('missing'),
    };

    async function logout() {
        'use server';
        await revokeCurrentOperatorSession();
        redirect('/admin/login?logged_out=1');
    }

    return (
        <div className="min-h-screen bg-panel text-ink">
            <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-line bg-panel-soft lg:flex">
                <div className="shrink-0 border-b border-line px-4 py-3.5">
                    <Link
                        href="/admin"
                        className="flex items-center gap-3 rounded-md px-1.5 py-1 hover:bg-surface"
                    >
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-accent-positive text-panel shadow-accent-positive-glow-strong">
                            <Tv size={18} aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                            <span className="block truncate font-display text-[15px] font-bold leading-tight text-ink">
                                {PRODUCT_NAME}
                            </span>
                            <span className="technical-label mt-0.5 block truncate text-[10px] text-muted">
                                {PRODUCT_DESCRIPTOR}
                            </span>
                        </span>
                    </Link>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
                    <AdminNav today={today} labels={navLabels} />
                </div>

                <div className="shrink-0 border-t border-line bg-panel/60 px-3.5 py-3 text-xs text-muted">
                    <div className="flex items-center gap-2.5">
                        <CircleUserRound
                            size={20}
                            className="shrink-0 text-accent-positive"
                            aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold text-ink">{session.displayName}</p>
                            <p className="technical-label truncate text-[10px] text-muted">
                                {session.handle} · {session.role}
                            </p>
                        </div>
                    </div>
                    <div className="mt-2.5 flex items-center gap-1.5">
                        <a
                            href={liveOutputHref(false)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-8 flex-1 items-center justify-center gap-1.5 rounded-md border border-line-strong bg-surface px-2 text-xs font-semibold text-ink hover:bg-surface-high"
                        >
                            <ExternalLink size={13} aria-hidden="true" />
                            <span>{tShell('openOutput')}</span>
                        </a>
                        <form action={logout}>
                            <button
                                className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 text-xs font-semibold text-muted hover:border-line-strong hover:bg-surface-high hover:text-ink"
                                title={tShell('logout')}
                            >
                                <LogOut size={13} aria-hidden="true" />
                                <span>{tShell('logout')}</span>
                            </button>
                        </form>
                    </div>
                    <div className="mt-2 border-t border-line/70 pt-2">
                        <Link
                            href="/"
                            className="inline-flex w-full items-center justify-between rounded-md px-2 py-1 text-[11px] font-medium text-muted hover:bg-surface hover:text-ink"
                        >
                            <span className="inline-flex items-center gap-1.5">
                                <Globe size={12} aria-hidden="true" />
                                {tShell('publicSite')}
                            </span>
                            <span aria-hidden="true">↗</span>
                        </Link>
                    </div>
                </div>
            </aside>

            <main className="min-w-0 lg:pl-64">
                <header className="sticky top-0 z-30 border-b border-line bg-panel/95 px-4 backdrop-blur lg:px-6">
                    <div className="mx-auto flex min-h-[60px] max-w-[1440px] items-center justify-between gap-3">
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2.5">
                                <AdminNav mobile today={today} labels={navLabels} />
                                <h1 className="truncate font-display text-lg font-semibold tracking-tight text-ink sm:text-xl">
                                    {title}
                                </h1>
                            </div>
                            {description ? (
                                <p className="mt-0.5 hidden max-w-3xl truncate text-xs text-muted md:block">
                                    {description}
                                </p>
                            ) : null}
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                            <Link
                                href="/live"
                                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-danger-line/70 bg-danger-soft/70 px-2.5 text-xs font-semibold text-danger-strong transition-colors hover:border-danger-line hover:bg-danger-soft"
                                title={tNav('liveConsole')}
                            >
                                <Radio size={13} aria-hidden="true" />
                                <span className="hidden sm:inline">{tShell('liveShortcut')}</span>
                            </Link>
                            <CommandPaletteTrigger label={tShell('quickJump')} />
                            <LocaleSwitcher />
                            {actions ? (
                                <div className="flex min-w-0 flex-wrap items-center gap-2">
                                    {actions}
                                </div>
                            ) : null}
                        </div>
                    </div>
                </header>

                <LiveTallyBar
                    initial={{
                        ok: status.ok,
                        activeTitle: status.activeTitle,
                        nextTitle: status.nextTitle,
                        nextSeconds: status.nextSeconds,
                        fallbackTitle: status.fallbackTitle,
                        health: status.health,
                        dayStatus: status.dayStatus,
                        serverSeconds,
                        timezone: PLAYOUT_TIMEZONE,
                        elapsedInBlock: null,
                        durationSeconds: null,
                    }}
                    labels={tallyLabels}
                />

                <div className="min-h-[calc(100vh-105px)] min-w-0 bg-panel p-4 sm:p-5 xl:p-6">
                    <div className="mx-auto min-w-0 max-w-[1440px]">
                        <Suspense fallback={null}>
                            <WorkspaceTabs today={today} />
                        </Suspense>
                        {children}
                    </div>
                </div>
            </main>
        </div>
    );
}
