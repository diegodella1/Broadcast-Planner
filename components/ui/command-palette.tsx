'use client';

import {
    CalendarDays,
    Clapperboard,
    ClipboardCheck,
    HeartPulse,
    History,
    LayoutDashboard,
    MonitorPlay,
    Music,
    Radio,
    Search,
    Settings,
    Users,
    Video,
    X,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';

import type { LucideIcon } from 'lucide-react';

type CommandEntry = {
    id: string;
    label: string;
    group: string;
    href: string;
    keywords: string;
    icon: LucideIcon;
};

function todayPlayoutDate() {
    try {
        return new Intl.DateTimeFormat('en-CA', {
            timeZone: 'America/Los_Angeles',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        }).format(new Date());
    } catch {
        return new Date().toISOString().slice(0, 10);
    }
}

export function openCommandPalette() {
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('bp:open-command-palette'));
    }
}

export function CommandPalette() {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [selectedIndex, setSelectedIndex] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);

    const commands = useMemo<CommandEntry[]>(() => {
        const today = todayPlayoutDate();

        return [
            {
                id: 'cockpit',
                label: 'Cockpit Dashboard',
                group: 'Control Room',
                href: '/admin',
                keywords: 'dashboard home overview control room',
                icon: LayoutDashboard,
            },
            {
                id: 'output',
                label: 'Output Control',
                group: 'Control Room',
                href: '/admin/output',
                keywords: 'obs vmix browser output reuters override stop broadcast',
                icon: MonitorPlay,
            },
            {
                id: 'live-console',
                label: 'Live Console (Send Live & Lower Third)',
                group: 'Control Room',
                href: '/live',
                keywords: 'live stream youtube hls lower third chyron override',
                icon: Radio,
            },
            {
                id: 'today-schedule',
                label: `Today's Rundown (${today})`,
                group: 'Programming',
                href: `/admin/schedule/${today}`,
                keywords: 'schedule rundown timeline today blocks playout',
                icon: CalendarDays,
            },
            {
                id: 'calendar',
                label: 'Programming Calendar',
                group: 'Programming',
                href: '/admin/calendar',
                keywords: 'calendar month days templates coverage',
                icon: CalendarDays,
            },
            {
                id: 'assets',
                label: 'Asset Library',
                group: 'Media & Plates',
                href: '/admin/assets',
                keywords: 'media videos images upload public url library',
                icon: Video,
            },
            {
                id: 'slides',
                label: 'Graphics & Broadcast Plates',
                group: 'Media & Plates',
                href: '/admin/slides',
                keywords: 'slides weather youtube fallback carousel plates',
                icon: Clapperboard,
            },
            {
                id: 'guests',
                label: 'Guests & Lineup Plates',
                group: 'Media & Plates',
                href: '/admin/guests',
                keywords: 'guests lineup speakers interviews people',
                icon: Users,
            },
            {
                id: 'music',
                label: 'Background Music Playlist',
                group: 'Media & Plates',
                href: '/admin/music',
                keywords: 'audio music bed tracks playlist mp3',
                icon: Music,
            },
            {
                id: 'health',
                label: 'System Health & Preflight',
                group: 'Operations',
                href: '/admin/health',
                keywords: 'health checks smoke readiness drill diagnostics',
                icon: HeartPulse,
            },
            {
                id: 'runbook',
                label: "Today's Runbook",
                group: 'Operations',
                href: `/admin/runbook/${today}`,
                keywords: 'runbook procedure checklist incident handoff',
                icon: ClipboardCheck,
            },
            {
                id: 'audit',
                label: 'Audit Trail',
                group: 'Operations',
                href: '/admin/audit',
                keywords: 'audit log history trace actions',
                icon: History,
            },
            {
                id: 'settings',
                label: 'Settings & Operators',
                group: 'Operations',
                href: '/admin/settings',
                keywords: 'settings operators tokens metadata refresh',
                icon: Settings,
            },
        ];
    }, []);

    const filtered = useMemo(() => {
        const needle = query.trim().toLowerCase();

        if (!needle) {
            return commands;
        }

        return commands.filter(
            (entry) =>
                entry.label.toLowerCase().includes(needle) ||
                entry.group.toLowerCase().includes(needle) ||
                entry.keywords.includes(needle),
        );
    }, [commands, query]);

    useEffect(() => {
        function togglePalette() {
            setOpen((current) => {
                const next = !current;

                if (next) {
                    setQuery('');
                    setSelectedIndex(0);
                }

                return next;
            });
        }

        function onKeyDown(event: KeyboardEvent) {
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
                event.preventDefault();
                togglePalette();
            }
        }

        function onCustomOpen() {
            setQuery('');
            setSelectedIndex(0);
            setOpen(true);
        }

        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('bp:open-command-palette', onCustomOpen);

        return () => {
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('bp:open-command-palette', onCustomOpen);
        };
    }, []);

    useEffect(() => {
        if (open) {
            window.setTimeout(() => inputRef.current?.focus(), 10);
        }
    }, [open]);

    function navigate(href: string) {
        setOpen(false);
        router.push(href);
    }

    if (!open) {
        return null;
    }

    return (
        <div
            className="fixed inset-0 z-[65] flex items-start justify-center bg-black/75 px-4 pt-[12vh] backdrop-blur-sm"
            role="presentation"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    setOpen(false);
                }
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label="Quick navigation"
                className="w-full max-w-lg overflow-hidden rounded-xl border border-line-strong bg-surface shadow-elevated"
            >
                <div className="flex items-center gap-2.5 border-b border-line bg-panel-soft px-3.5 py-2.5">
                    <Search
                        size={16}
                        className="shrink-0 text-accent-positive"
                        aria-hidden="true"
                    />
                    <input
                        ref={inputRef}
                        value={query}
                        onChange={(event) => {
                            setQuery(event.target.value);
                            setSelectedIndex(0);
                        }}
                        onKeyDown={(event) => {
                            if (event.key === 'Escape') {
                                event.preventDefault();
                                setOpen(false);
                            } else if (event.key === 'ArrowDown') {
                                event.preventDefault();
                                setSelectedIndex((idx) =>
                                    filtered.length ? (idx + 1) % filtered.length : 0,
                                );
                            } else if (event.key === 'ArrowUp') {
                                event.preventDefault();
                                setSelectedIndex((idx) =>
                                    filtered.length
                                        ? (idx - 1 + filtered.length) % filtered.length
                                        : 0,
                                );
                            } else if (event.key === 'Enter' && filtered[selectedIndex]) {
                                event.preventDefault();
                                navigate(filtered[selectedIndex]!.href);
                            }
                        }}
                        placeholder="Jump to schedule, output, assets, slides, health..."
                        className="min-h-9 w-full border-0 bg-transparent px-1 text-sm text-ink shadow-none focus:shadow-none focus:outline-none"
                    />
                    <button
                        type="button"
                        onClick={() => setOpen(false)}
                        className="grid h-7 w-7 shrink-0 place-items-center rounded border border-line bg-surface text-muted hover:text-ink"
                        aria-label="Close quick navigation"
                    >
                        <X size={14} aria-hidden="true" />
                    </button>
                </div>
                <div className="max-h-[55vh] overflow-y-auto p-2">
                    {filtered.length ? (
                        <ul role="listbox" aria-label="Destinations" className="grid gap-1">
                            {filtered.map((entry, index) => {
                                const Icon = entry.icon;
                                const active = index === selectedIndex;

                                return (
                                    <li key={entry.id}>
                                        <button
                                            type="button"
                                            role="option"
                                            aria-selected={active}
                                            onMouseEnter={() => setSelectedIndex(index)}
                                            onClick={() => navigate(entry.href)}
                                            className={[
                                                'flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm',
                                                active
                                                    ? 'bg-surface-selected-positive text-info-strong'
                                                    : 'text-ink hover:bg-surface-high',
                                            ].join(' ')}
                                        >
                                            <Icon
                                                size={16}
                                                className={
                                                    active ? 'text-accent-positive' : 'text-muted'
                                                }
                                                aria-hidden="true"
                                            />
                                            <span className="min-w-0 flex-1 truncate font-medium">
                                                {entry.label}
                                            </span>
                                            <span className="technical-label shrink-0 text-[10px] text-muted">
                                                {entry.group}
                                            </span>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    ) : (
                        <p className="px-3 py-8 text-center text-sm text-muted">
                            No matching views found.
                        </p>
                    )}
                </div>
                <div className="flex items-center justify-between border-t border-line bg-panel-soft px-3.5 py-2 text-[11px] text-muted">
                    <span>↑↓ navigate · Enter open · Esc close</span>
                    <span className="font-technical text-[10px]">⌘K / Ctrl+K</span>
                </div>
            </div>
        </div>
    );
}
