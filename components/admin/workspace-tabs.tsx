'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';

type TabDef = {
    href: string;
    label: string;
    match: (path: string) => boolean;
    preserveDate?: boolean;
};

export function WorkspaceTabs({ today }: { today: string }) {
    const path = usePathname();
    const search = useSearchParams();
    const t = useTranslations('nav');

    const requestedDate = search.get('date');
    const validDate =
        requestedDate && /^\d{4}-\d{2}-\d{2}$/.test(requestedDate) ? requestedDate : today;
    const date =
        path.match(/^\/admin\/(?:schedule|runbook)\/(\d{4}-\d{2}-\d{2})/)?.[1] ?? validDate;
    const dateQuery = new URLSearchParams(search.toString());
    dateQuery.set('date', date);

    const contentPaths = ['/admin/assets', '/admin/slides', '/admin/guests', '/admin/music'];
    const isContent = contentPaths.some((p) => path === p || path.startsWith(`${p}/`));
    const isProgramming = path.startsWith('/admin/schedule') || path === '/admin/calendar';
    const isBroadcast = path === '/admin/output' || path === '/live' || path.startsWith('/live/');
    const isOperations =
        path === '/admin/health' || path.startsWith('/admin/runbook') || path === '/admin/audit';

    let ariaLabel = '';
    let tabs: TabDef[] = [];

    if (isContent) {
        ariaLabel = t('groups.library');
        tabs = [
            {
                href: '/admin/assets',
                label: t('assets'),
                match: (p) => p === '/admin/assets',
                preserveDate: true,
            },
            {
                href: '/admin/slides',
                label: t('slides'),
                match: (p) => p === '/admin/slides',
                preserveDate: true,
            },
            {
                href: '/admin/guests',
                label: t('guests'),
                match: (p) => p === '/admin/guests',
                preserveDate: true,
            },
            {
                href: '/admin/music',
                label: t('music'),
                match: (p) => p === '/admin/music',
                preserveDate: true,
            },
        ];
    } else if (isProgramming) {
        ariaLabel = t('groups.programming');
        tabs = [
            {
                href: `/admin/schedule/${date}`,
                label: t('groups.programming'),
                match: (p) => p.startsWith('/admin/schedule'),
                preserveDate: true,
            },
            {
                href: '/admin/calendar',
                label: t('calendar'),
                match: (p) => p === '/admin/calendar',
                preserveDate: true,
            },
        ];
    } else if (isBroadcast) {
        ariaLabel = t('output');
        tabs = [
            {
                href: '/admin/output',
                label: t('output'),
                match: (p) => p === '/admin/output',
            },
            {
                href: '/live',
                label: t('liveConsole'),
                match: (p) => p === '/live' || p.startsWith('/live/'),
            },
        ];
    } else if (isOperations) {
        ariaLabel = t('operations');
        tabs = [
            {
                href: '/admin/health',
                label: t('health'),
                match: (p) => p === '/admin/health',
            },
            {
                href: `/admin/runbook/${date}`,
                label: t('runbook'),
                match: (p) => p.startsWith('/admin/runbook'),
            },
            {
                href: '/admin/audit',
                label: t('audit'),
                match: (p) => p === '/admin/audit',
            },
        ];
    }

    if (!tabs.length) {
        return null;
    }

    return (
        <nav
            aria-label={ariaLabel}
            className="mb-5 flex flex-wrap items-center gap-1.5 border-b border-line pb-3"
        >
            {tabs.map((tab) => {
                const active = tab.match(path);
                const href = tab.preserveDate ? `${tab.href}?${dateQuery}` : tab.href;

                return (
                    <Link
                        key={tab.href}
                        href={href}
                        aria-current={active ? 'page' : undefined}
                        className={[
                            'inline-flex min-h-9 items-center rounded-md border px-3 text-sm font-medium transition-colors',
                            active
                                ? 'border-accent-positive/40 bg-surface-selected-positive font-semibold text-info-strong'
                                : 'border-transparent text-muted hover:bg-surface hover:text-ink',
                        ].join(' ')}
                    >
                        {tab.label}
                    </Link>
                );
            })}
        </nav>
    );
}
