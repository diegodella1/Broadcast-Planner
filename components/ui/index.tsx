import clsx from 'clsx';
import Link from 'next/link';

import type { ReactNode } from 'react';

type Tone = 'neutral' | 'ok' | 'warn' | 'danger' | 'info';

export function MetricTile({
    label,
    value,
    detail,
    tone = 'neutral',
    href,
}: {
    label: string;
    value: string;
    detail: string;
    tone?: Tone;
    href?: string;
}) {
    const body = (
        <>
            <span
                aria-hidden="true"
                className={clsx('absolute inset-y-0 left-0 w-1', toneBar(tone))}
            />
            <p className="technical-label text-muted">{label}</p>
            <p
                className={clsx(
                    'mt-2 font-mono text-2xl font-semibold tracking-tight tabular-nums',
                    toneText(tone),
                )}
            >
                {value}
            </p>
            <p className="mt-1 text-xs leading-5 text-muted">{detail}</p>
        </>
    );

    if (href) {
        return (
            <Link
                href={href}
                className={clsx(
                    'surface-card group relative block overflow-hidden p-4 pl-5 hover:border-line-strong hover:bg-surface-high',
                    toneBorder(tone),
                )}
            >
                {body}
            </Link>
        );
    }

    return (
        <section
            className={clsx(
                'surface-card relative overflow-hidden p-4 pl-5',
                toneBorder(tone),
            )}
        >
            {body}
        </section>
    );
}

export function ClearStateBadge({
    tone = 'neutral',
    children,
}: {
    tone?: Tone;
    children: ReactNode;
}) {
    return (
        <span
            className={clsx(
                'technical-label inline-flex min-h-6 items-center gap-1.5 rounded-full border px-2.5 py-0.5',
                stateBadgeTone(tone),
            )}
        >
            {children}
        </span>
    );
}

export function ActionHint({
    label,
    children,
    tone = 'info',
}: {
    label: string;
    children: ReactNode;
    tone?: Tone;
}) {
    return (
        <div className={clsx('rounded-md border px-3 py-2 text-sm', noticeTone(tone))}>
            <p className="technical-label text-[0.65rem]">{label}</p>
            <div className="mt-1 leading-5 text-ink">{children}</div>
        </div>
    );
}

export function Notice({
    tone = 'info',
    title,
    children,
}: {
    tone?: Tone;
    title?: string;
    children: ReactNode;
}) {
    return (
        <div className={clsx('mb-4 rounded-lg border px-4 py-3 text-sm', noticeTone(tone))}>
            {title ? <p className="font-semibold">{title}</p> : null}
            <div className={clsx('leading-6', title ? 'mt-1 text-ink/90' : '')}>{children}</div>
        </div>
    );
}

export function StatusBanner({
    tone = 'info',
    label,
    title,
    detail,
    action,
}: {
    tone?: Tone;
    label: string;
    title: string;
    detail?: ReactNode;
    action?: ReactNode;
}) {
    return (
        <section className={clsx('mb-4 rounded-lg border px-4 py-3', noticeTone(tone))}>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                    <p className="technical-label text-[0.65rem]">{label}</p>
                    <h2 className="mt-1 truncate font-display text-base font-semibold text-ink">
                        {title}
                    </h2>
                    {detail ? <div className="mt-1 text-sm text-ink/80">{detail}</div> : null}
                </div>
                {action ? (
                    <div className="flex min-w-0 flex-wrap items-center gap-2">{action}</div>
                ) : null}
            </div>
        </section>
    );
}

export function PrimaryActionPanel({
    eyebrow,
    title,
    detail,
    action,
    secondary,
}: {
    eyebrow: string;
    title: string;
    detail: ReactNode;
    action: ReactNode;
    secondary?: ReactNode;
}) {
    return (
        <section className="mb-5 rounded-lg border border-info-line bg-info-soft p-4 shadow-accent-positive-glow">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0">
                    <p className="eyebrow text-accent-positive">{eyebrow}</p>
                    <h2 className="mt-1 font-display text-xl font-semibold text-ink md:text-2xl">
                        {title}
                    </h2>
                    <div className="mt-1 max-w-3xl text-sm leading-6 text-muted">{detail}</div>
                </div>
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                    {action}
                    {secondary}
                </div>
            </div>
        </section>
    );
}

export function EmptyState({
    title,
    children,
    action,
}: {
    title: string;
    children: ReactNode;
    action?: ReactNode;
}) {
    return (
        <div className="rounded-lg border border-dashed border-line-strong bg-panel-soft px-5 py-6 text-sm">
            <p className="font-display text-base font-semibold text-ink">{title}</p>
            <div className="mt-1.5 max-w-2xl leading-6 text-muted">{children}</div>
            {action ? <div className="mt-4">{action}</div> : null}
        </div>
    );
}

export function FormHeader({ title, detail }: { title: string; detail: string }) {
    return (
        <div>
            <h2 className="font-display text-base font-semibold text-ink">{title}</h2>
            <p className="mt-1 text-sm leading-5 text-muted">{detail}</p>
        </div>
    );
}

export function Field({
    label,
    hint,
    children,
    className,
}: {
    label: string;
    hint?: string;
    children: ReactNode;
    className?: string;
}) {
    return (
        <label className={clsx('grid gap-1.5 text-xs font-semibold text-muted', className)}>
            <span className="text-ink/80">{label}</span>
            {children}
            {hint ? (
                <span className="text-[0.7rem] font-normal leading-4 text-muted">{hint}</span>
            ) : null}
        </label>
    );
}

export function FilterLink({
    href,
    active,
    children,
}: {
    href: string;
    active: boolean;
    children: ReactNode;
}) {
    return (
        <Link className={active ? 'chip-active' : 'chip'} href={href}>
            {children}
        </Link>
    );
}

export function ButtonLink({
    href,
    variant = 'primary',
    children,
}: {
    href: string;
    variant?: 'primary' | 'secondary';
    children: ReactNode;
}) {
    return (
        <Link className={variant === 'secondary' ? 'btn-secondary' : 'btn-primary'} href={href}>
            {children}
        </Link>
    );
}

function toneBorder(tone: Tone) {
    switch (tone) {
        case 'ok':
            return 'border-success-line';
        case 'warn':
            return 'border-warn-line';
        case 'danger':
            return 'border-danger-line';
        case 'info':
            return 'border-info-line';
        default:
            return 'border-line';
    }
}

function toneText(tone: Tone) {
    switch (tone) {
        case 'ok':
            return 'text-success-strong';
        case 'warn':
            return 'text-warn-strong';
        case 'danger':
            return 'text-danger-strong';
        case 'info':
            return 'text-info-strong';
        default:
            return 'text-ink';
    }
}

function toneBar(tone: Tone) {
    switch (tone) {
        case 'ok':
            return 'bg-success';
        case 'warn':
            return 'bg-warn';
        case 'danger':
            return 'bg-danger';
        case 'info':
            return 'bg-info';
        default:
            return 'bg-line-strong';
    }
}

function noticeTone(tone: Tone) {
    switch (tone) {
        case 'ok':
            return 'border-success-line bg-success-soft text-success-strong';
        case 'warn':
            return 'border-warn-line bg-warn-soft text-warn-strong';
        case 'danger':
            return 'border-danger-line bg-danger-soft text-danger-strong';
        default:
            return 'border-info-line bg-info-soft text-info-strong';
    }
}

function stateBadgeTone(tone: Tone) {
    switch (tone) {
        case 'ok':
            return 'border-success-line bg-success-soft text-success-strong';
        case 'warn':
            return 'border-warn-line bg-warn-soft text-warn-strong';
        case 'danger':
            return 'border-danger-line bg-danger-soft text-danger-strong';
        case 'info':
            return 'border-info-line bg-info-soft text-info-strong';
        default:
            return 'border-line bg-panel-soft text-ink';
    }
}
