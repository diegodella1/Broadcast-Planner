import { ChevronDown } from 'lucide-react';

import { AdminShell } from '@/components/admin/admin-shell';
import { EmptyState, Field, StatusBanner } from '@/components/ui';
import { StatusPill } from '@/components/ui/status-pill';
import { getAuditEvents } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function AuditPage({
    searchParams,
}: {
    searchParams: Promise<{ action?: string; entity?: string }>;
}) {
    const params = await searchParams;
    const events = await getAuditEvents({
        ...(params.action ? { action: params.action } : {}),
        ...(params.entity ? { entityType: params.entity } : {}),
        limit: 50,
    });
    const actions = [...new Set(events.map((event) => event.action))].sort();
    const entities = [...new Set(events.map((event) => event.entityType))].sort();

    return (
        <AdminShell
            title="Audit trail"
            description="Operational record for schedule, media, Public media, settings and output actions."
        >
            <StatusBanner
                tone="info"
                label="Identity mode"
                title="Operator approval records"
                detail="Prepare Tomorrow approvals record the operator handle and role, the previous commitments and every added block. Other events may retain operational actor labels."
            />

            <section className="surface-panel mb-5 p-4">
                <form className="grid gap-3 md:grid-cols-[1fr_1fr_130px]" action="/admin/audit">
                    <Field label="Action">
                        <select
                            name="action"
                            defaultValue={params.action ?? ''}
                            className="px-3 py-2 text-sm font-normal"
                        >
                            <option value="">Any action</option>
                            {actions.map((action) => (
                                <option key={action} value={action}>
                                    {action}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Entity">
                        <select
                            name="entity"
                            defaultValue={params.entity ?? ''}
                            className="px-3 py-2 text-sm font-normal"
                        >
                            <option value="">Any entity</option>
                            {entities.map((entity) => (
                                <option key={entity} value={entity}>
                                    {entity}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <button className="btn-secondary self-end">Filter</button>
                </form>
            </section>

            <div className="surface-panel overflow-hidden">
                <div className="divide-y divide-line">
                    {events.map((event) => (
                        <article
                            key={event.id}
                            className="grid gap-3 px-4 py-3.5 md:grid-cols-[190px_minmax(0,1fr)_110px]"
                        >
                            <div>
                                <p className="font-technical text-xs font-semibold text-ink">
                                    {formatDate(event.createdAt)}
                                </p>
                                <p className="mt-1 font-technical text-[11px] text-muted">
                                    {event.actor}
                                </p>
                            </div>
                            <div className="min-w-0">
                                <p className="font-semibold text-ink">{event.action}</p>
                                <p className="mt-0.5 font-technical text-xs text-muted">
                                    {event.entityType}
                                    {event.entityId ? ` · ${event.entityId}` : ''}
                                </p>
                                <details className="group mt-2">
                                    <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-xs font-medium text-accent-positive hover:underline marker:hidden">
                                        <span>Metadata</span>
                                        <ChevronDown
                                            size={12}
                                            aria-hidden="true"
                                            className="transition-transform group-open:rotate-180"
                                        />
                                    </summary>
                                    <pre className="mt-2 max-h-40 overflow-auto rounded-md border border-line bg-panel-soft p-2.5 font-technical text-[11px] text-muted">
                                        {JSON.stringify(event.metadata, null, 2)}
                                    </pre>
                                </details>
                            </div>
                            <div className="md:flex md:justify-end">
                                <StatusPill
                                    status={event.result === 'failure' ? 'failed' : 'ready'}
                                    label={event.result}
                                />
                            </div>
                        </article>
                    ))}
                </div>
                {events.length === 0 ? (
                    <div className="p-4">
                        <EmptyState title="No audit events">
                            Change filters or perform an admin action to record an audit event.
                        </EmptyState>
                    </div>
                ) : null}
            </div>
        </AdminShell>
    );
}

function formatDate(value: string) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return value || 'unknown';
    }

    return new Intl.DateTimeFormat('en', {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(date);
}
