import clsx from 'clsx';

export function StatusPill({ status, label }: { status: string; label?: string }) {
    const normalized = status.toLowerCase();
    const displayLabel = label ?? statusLabels[normalized] ?? status.replaceAll('_', ' ');

    return (
        <span
            className={clsx(
                'inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold leading-none tracking-wide',
                pillTone(normalized),
            )}
        >
            <span
                aria-hidden="true"
                className={clsx(
                    'h-1.5 w-1.5 rounded-full',
                    dotTone(normalized),
                    (normalized === 'on_air' || normalized === 'live') && 'animate-pulse',
                )}
            />
            {displayLabel}
        </span>
    );
}

function pillTone(status: string) {
    switch (status) {
        case 'on_air':
        case 'live':
            return 'border-danger bg-danger text-white shadow-tally-live';
        case 'ready':
        case 'active':
        case 'ok':
        case 'fresh':
            return 'border-success-line bg-success-soft text-success-strong';
        case 'syncing':
        case 'pending':
            return 'border-info-line bg-info-soft text-info-strong';
        case 'needs_review':
        case 'review':
        case 'stale':
        case 'warning':
        case 'degraded':
        case 'missing':
            return 'border-warn-line bg-warn-soft text-warn-strong';
        case 'failed':
        case 'fail':
        case 'critical':
        case 'error':
            return 'border-danger-line bg-danger-soft text-danger-strong';
        case 'archived':
            return 'border-line-strong bg-panel text-muted';
        default:
            return 'border-line bg-panel-soft text-muted';
    }
}

function dotTone(status: string) {
    switch (status) {
        case 'on_air':
        case 'live':
            return 'bg-white';
        case 'ready':
        case 'active':
        case 'ok':
        case 'fresh':
            return 'bg-success';
        case 'syncing':
        case 'pending':
            return 'bg-info';
        case 'needs_review':
        case 'review':
        case 'stale':
        case 'warning':
        case 'degraded':
        case 'missing':
            return 'bg-warn';
        case 'failed':
        case 'fail':
        case 'critical':
        case 'error':
            return 'bg-danger';
        case 'archived':
            return 'bg-line-strong';
        default:
            return 'bg-muted';
    }
}

const statusLabels: Record<string, string> = {
    active: 'Active',
    archived: 'Archived',
    critical: 'Critical',
    degraded: 'Degraded',
    draft: 'Draft',
    failed: 'Failed',
    fresh: 'Fresh',
    inherit: 'Inherited',
    live: 'Live',
    missing: 'Missing',
    needs_review: 'Needs review',
    ok: 'Ready',
    on_air: 'ON AIR',
    pending: 'Pending',
    ready: 'Ready',
    review: 'Review',
    stale: 'Stale',
    syncing: 'Syncing',
    warning: 'Warning',
};
