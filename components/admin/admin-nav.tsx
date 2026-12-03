'use client';

import {
    Activity,
    LayoutDashboard,
    ListVideo,
    Menu,
    MonitorPlay,
    Settings,
    Video,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

import { SlideOverDrawer } from '@/components/ui/drawer';

import type { LucideIcon } from 'lucide-react';

export type AdminNavLabels = {
    groups: {
        controlRoom: string;
        programming: string;
        library: string;
        operations: string;
    };
    cockpit: string;
    todayRundown: string;
    calendar: string;
    assets: string;
    slides: string;
    guests: string;
    music: string;
    settings: string;
    output: string;
    liveConsole: string;
    health: string;
    runbook: string;
    audit: string;
    operations: string;
    menu: string;
};

type NavItem = {
    key: string;
    label: string;
    href: string;
    icon: LucideIcon;
    match?: 'exact';
    activePaths?: string[];
    badge?: string;
};

type NavGroup = {
    label: string;
    items: NavItem[];
};

const defaultLabels: AdminNavLabels = {
    groups: {
        controlRoom: 'Linear channel',
        programming: 'Programming',
        library: 'Content',
        operations: 'Administration',
    },
    cockpit: 'Home',
    todayRundown: "Today's Rundown",
    calendar: 'Calendar',
    assets: 'Asset Library',
    slides: 'Graphics & Plates',
    guests: 'Guests',
    music: 'Music Bed',
    settings: 'Settings',
    output: 'Broadcast',
    liveConsole: 'Live Console',
    health: 'Health',
    runbook: 'Runbook',
    audit: 'Audit Trail',
    operations: 'Operations',
    menu: 'Menu',
};

function buildNavGroups(today: string, labels: AdminNavLabels): NavGroup[] {
    return [
        {
            label: labels.groups.controlRoom,
            items: [
                {
                    key: 'home',
                    label: labels.cockpit,
                    href: '/admin',
                    icon: LayoutDashboard,
                    match: 'exact',
                },
                {
                    key: 'content',
                    label: labels.groups.library,
                    href: '/admin/assets',
                    icon: Video,
                    activePaths: [
                        '/admin/assets',
                        '/admin/slides',
                        '/admin/guests',
                        '/admin/music',
                        '/admin/prepare',
                    ],
                },
                {
                    key: 'program',
                    label: labels.groups.programming,
                    href: `/admin/schedule/${today}`,
                    icon: ListVideo,
                    activePaths: ['/admin/schedule', '/admin/calendar', '/admin/program'],
                },
                {
                    key: 'output',
                    label: labels.output,
                    href: '/admin/output',
                    icon: MonitorPlay,
                    activePaths: ['/admin/output', '/admin/operate', '/live'],
                },
            ],
        },
        {
            label: labels.groups.operations,
            items: [
                {
                    key: 'operations',
                    label: labels.operations,
                    href: '/admin/health',
                    icon: Activity,
                    activePaths: ['/admin/health', '/admin/runbook', '/admin/audit'],
                },
                {
                    key: 'settings',
                    label: labels.settings,
                    href: '/admin/settings',
                    icon: Settings,
                },
            ],
        },
    ];
}

export function AdminNav({
    mobile = false,
    today,
    labels = defaultLabels,
}: {
    mobile?: boolean;
    today: string;
    labels?: AdminNavLabels;
}) {
    const pathname = usePathname();
    const [mobileOpen, setMobileOpen] = useState(false);
    const navGroups = buildNavGroups(today, labels);
    const activeHref = findActiveHref(pathname, navGroups);

    if (mobile) {
        return (
            <div className="lg:hidden">
                <button
                    type="button"
                    onClick={() => setMobileOpen(true)}
                    className="inline-flex h-9 items-center gap-2 rounded-md border border-line-strong bg-surface px-2.5 text-sm font-semibold text-ink hover:bg-surface-high"
                    aria-label={labels.menu}
                >
                    <Menu size={16} aria-hidden="true" />
                    <span className="hidden sm:inline">{labels.menu}</span>
                </button>
                <SlideOverDrawer
                    open={mobileOpen}
                    onClose={() => setMobileOpen(false)}
                    label="Admin sections"
                    eyebrow="Navigation"
                    title="Broadcast Planner"
                    side="left"
                    widthClass="max-w-xs"
                >
                    <nav className="grid gap-5 p-4" aria-label="Admin sections mobile">
                        {navGroups.map((group) => (
                            <NavGroupSection
                                key={group.label}
                                group={group}
                                activeHref={activeHref}
                                onNavigate={() => setMobileOpen(false)}
                            />
                        ))}
                    </nav>
                </SlideOverDrawer>
            </div>
        );
    }

    return (
        <nav className="mt-5 grid gap-6" aria-label="Admin sections">
            {navGroups.map((group) => (
                <NavGroupSection key={group.label} group={group} activeHref={activeHref} />
            ))}
        </nav>
    );
}

function NavGroupSection({
    group,
    activeHref,
    onNavigate,
}: {
    group: NavGroup;
    activeHref: string | null;
    onNavigate?: () => void;
}) {
    return (
        <section>
            <p className="technical-label px-2.5 text-[10px] text-subtle">{group.label}</p>
            <div className="mt-2 grid gap-1">
                {group.items.map(({ key, label, href, icon: Icon, badge }) => {
                    const active = href === activeHref;

                    return (
                        <Link
                            key={key}
                            href={href}
                            {...(onNavigate ? { onClick: onNavigate } : {})}
                            aria-current={active ? 'page' : undefined}
                            className={[
                                'group flex min-h-10 items-center gap-2.5 rounded-md border-l-2 px-3 text-[13px] font-medium transition-colors',
                                active
                                    ? 'border-accent-positive bg-surface-selected-positive font-semibold text-info-strong'
                                    : 'border-transparent text-muted hover:bg-surface hover:text-ink',
                            ].join(' ')}
                        >
                            <Icon
                                size={16}
                                aria-hidden="true"
                                className={
                                    active
                                        ? 'shrink-0 text-accent-positive'
                                        : 'shrink-0 text-subtle group-hover:text-ink'
                                }
                            />
                            <span className="min-w-0 flex-1 truncate">{label}</span>
                            {badge ? (
                                <span className="rounded border border-danger-line bg-danger-soft px-1.5 py-0.5 font-technical text-[9px] font-bold text-danger-strong">
                                    {badge}
                                </span>
                            ) : null}
                        </Link>
                    );
                })}
            </div>
        </section>
    );
}

function findActiveHref(pathname: string, navGroups: NavGroup[]): string | null {
    for (const group of navGroups) {
        for (const item of group.items) {
            if (pathname === item.href.split('?')[0]) {
                return item.href;
            }
        }
    }

    for (const group of navGroups) {
        for (const item of group.items) {
            if (
                item.activePaths?.some(
                    (path) => pathname === path || pathname.startsWith(`${path}/`),
                )
            ) {
                return item.href;
            }
        }
    }

    for (const group of navGroups) {
        for (const item of group.items) {
            if (item.match === 'exact') {
                continue;
            }
            const basePath = item.href.split('?')[0]!;

            if (pathname.startsWith(`${basePath}/`)) {
                return item.href;
            }
        }
    }

    return null;
}
