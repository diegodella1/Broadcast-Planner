'use client';

import { ArrowRight, Menu, Tv } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';

import { SlideOverDrawer } from '@/components/ui/drawer';
import { PRODUCT_DESCRIPTOR, PRODUCT_NAME } from '@/lib/brand';

const PUBLIC_NAV = [
    { label: 'Home', href: '/' },
    { label: 'Use Cases', href: '/use-cases' },
    { label: 'How-To', href: '/how-to' },
    { label: 'About', href: '/about' },
    { label: 'FAQ', href: '/faq' },
    { label: 'Manual', href: '/manual' },
] as const;

export function PublicShell({ children }: { children: ReactNode }) {
    const pathname = usePathname();
    const [mobileOpen, setMobileOpen] = useState(false);

    return (
        <div className="flex min-h-screen flex-col bg-panel text-ink">
            <header className="sticky top-0 z-30 border-b border-line bg-panel/90 backdrop-blur">
                <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-6">
                    <Link
                        href="/"
                        className="flex items-center gap-2.5 rounded-md py-1 hover:opacity-95"
                    >
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-accent-positive text-panel shadow-accent-positive-glow-strong">
                            <Tv size={18} aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                            <span className="block font-display text-base font-bold leading-tight text-ink">
                                {PRODUCT_NAME}
                            </span>
                            <span className="technical-label block text-[9px] text-muted">
                                {PRODUCT_DESCRIPTOR}
                            </span>
                        </span>
                    </Link>

                    <nav
                        aria-label="Primary navigation"
                        className="hidden items-center gap-1 md:flex"
                    >
                        {PUBLIC_NAV.map((item) => {
                            const active =
                                item.href === '/'
                                    ? pathname === '/'
                                    : pathname === item.href ||
                                      pathname.startsWith(`${item.href}/`);

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    aria-current={active ? 'page' : undefined}
                                    className={[
                                        'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                                        active
                                            ? 'bg-surface-selected-positive font-semibold text-info-strong'
                                            : 'text-muted hover:bg-surface hover:text-ink',
                                    ].join(' ')}
                                >
                                    {item.label}
                                </Link>
                            );
                        })}
                    </nav>

                    <div className="flex items-center gap-2">
                        <Link
                            href="/admin"
                            className="btn-primary hidden min-h-9 px-3.5 text-xs sm:inline-flex"
                        >
                            Open Control Room
                            <ArrowRight size={14} aria-hidden="true" />
                        </Link>
                        <button
                            type="button"
                            onClick={() => setMobileOpen(true)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-line-strong bg-surface text-ink hover:bg-surface-high md:hidden"
                            aria-label="Open menu"
                        >
                            <Menu size={17} aria-hidden="true" />
                        </button>
                    </div>
                </div>
            </header>

            <SlideOverDrawer
                open={mobileOpen}
                onClose={() => setMobileOpen(false)}
                label="Site navigation"
                eyebrow={PRODUCT_NAME}
                title="Navigation"
                side="right"
                widthClass="max-w-xs"
            >
                <div className="grid gap-1 p-4">
                    {PUBLIC_NAV.map((item) => {
                        const active =
                            item.href === '/'
                                ? pathname === '/'
                                : pathname === item.href || pathname.startsWith(`${item.href}/`);

                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={() => setMobileOpen(false)}
                                className={[
                                    'flex min-h-10 items-center rounded-md px-3 text-sm font-semibold',
                                    active
                                        ? 'bg-surface-selected-positive text-info-strong'
                                        : 'text-muted hover:bg-surface-high hover:text-ink',
                                ].join(' ')}
                            >
                                {item.label}
                            </Link>
                        );
                    })}
                    <div className="mt-4 border-t border-line pt-4">
                        <Link
                            href="/admin"
                            onClick={() => setMobileOpen(false)}
                            className="btn-primary w-full justify-center"
                        >
                            Open Control Room
                            <ArrowRight size={14} aria-hidden="true" />
                        </Link>
                    </div>
                </div>
            </SlideOverDrawer>

            <main className="flex-1">{children}</main>

            <footer className="border-t border-line bg-panel-soft">
                <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <span className="grid h-8 w-8 place-items-center rounded-md bg-accent-positive text-panel">
                                <Tv size={16} aria-hidden="true" />
                            </span>
                            <span className="font-display text-base font-bold text-ink">
                                {PRODUCT_NAME}
                            </span>
                        </div>
                        <p className="mt-3 max-w-sm text-sm leading-6 text-muted">
                            Browser-native 24/7 linear playout control room. Schedule the day,
                            verify every asset, run live overrides and feed OBS or vMix without dead
                            air.
                        </p>
                        <p className="mt-4 font-technical text-[11px] uppercase tracking-wider text-subtle">
                            Linear Playout · OBS / vMix Capture · Automatic Fallback
                        </p>
                    </div>

                    <div>
                        <p className="technical-label text-[10px] text-muted">Product & Guides</p>
                        <ul className="mt-3 grid gap-2 text-sm">
                            <li>
                                <Link href="/" className="text-muted hover:text-ink">
                                    Home
                                </Link>
                            </li>
                            <li>
                                <Link href="/use-cases" className="text-muted hover:text-ink">
                                    Use Cases
                                </Link>
                            </li>
                            <li>
                                <Link href="/how-to" className="text-muted hover:text-ink">
                                    How-To Playbook
                                </Link>
                            </li>
                            <li>
                                <Link href="/about" className="text-muted hover:text-ink">
                                    About
                                </Link>
                            </li>
                            <li>
                                <Link href="/faq" className="text-muted hover:text-ink">
                                    FAQ
                                </Link>
                            </li>
                        </ul>
                    </div>

                    <div>
                        <p className="technical-label text-[10px] text-muted">Operator Console</p>
                        <ul className="mt-3 grid gap-2 text-sm">
                            <li>
                                <Link href="/admin" className="text-muted hover:text-ink">
                                    Cockpit Dashboard
                                </Link>
                            </li>
                            <li>
                                <Link href="/admin/calendar" className="text-muted hover:text-ink">
                                    Programming Calendar
                                </Link>
                            </li>
                            <li>
                                <Link href="/admin/output" className="text-muted hover:text-ink">
                                    Output Control
                                </Link>
                            </li>
                            <li>
                                <Link href="/live" className="text-muted hover:text-ink">
                                    Live Console
                                </Link>
                            </li>
                            <li>
                                <Link href="/manual" className="text-muted hover:text-ink">
                                    Technical Manual
                                </Link>
                            </li>
                        </ul>
                    </div>
                </div>
                <div className="border-t border-line">
                    <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-4 text-xs text-subtle sm:px-6">
                        <span>{PRODUCT_NAME} · Carbon Precision Broadcast Suite</span>
                        <span className="font-technical">24/7 READY · ZERO DEAD AIR</span>
                    </div>
                </div>
            </footer>
        </div>
    );
}
