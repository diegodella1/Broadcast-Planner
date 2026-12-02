import { AdminShell } from '@/components/admin/admin-shell';
import { SubmitButton } from '@/components/forms/submit-button';
import { AssistantSettings } from '@/components/settings/assistant-settings';
import { Field, FormHeader, MetricTile, Notice } from '@/components/ui';
import { StatusPill } from '@/components/ui/status-pill';
import { getCsrfToken } from '@/lib/auth/csrf';
import { createOperator, listOperators } from '@/lib/auth/operators';
import { getMetadataRefreshHealth } from '@/lib/media/asset-metadata';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
    const [metadataHealth, operators] = await Promise.all([
        getMetadataRefreshHealth(),
        listOperators().catch(() => []),
    ]);
    const config =
        metadataHealth.settings?.publicConfig &&
        typeof metadataHealth.settings.publicConfig === 'object'
            ? (metadataHealth.settings.publicConfig as Record<string, unknown>)
            : {};
    const lastRefresh = textValue(config.last_refresh_at) || 'Never';
    const checked = textValue(config.last_refresh_count) || '0';
    const failed = textValue(config.last_refresh_failed_count) || '0';

    async function addOperator(formData: FormData) {
        'use server';
        await createOperator({
            handle: String(formData.get('handle') || ''),
            displayName: String(formData.get('display_name') || ''),
            role: String(formData.get('role') || 'operator'),
            token: String(formData.get('token') || ''),
        });
    }

    return (
        <AdminShell title="Settings" description="Metadata refresh status and operator access.">
            <section className="mb-5 grid gap-3 md:grid-cols-3">
                <MetricTile
                    label="Last metadata refresh"
                    value={lastRefresh}
                    detail={`${checked} assets checked`}
                    tone={lastRefresh === 'Never' ? 'warn' : 'ok'}
                />
                <MetricTile
                    label="Refresh failures"
                    value={failed}
                    detail="Latest daily batch"
                    tone={failed === '0' ? 'ok' : 'warn'}
                />
                <MetricTile
                    label="Needs review"
                    value={String(metadataHealth.needsReview)}
                    detail="Public media blocked from scheduling"
                    tone={metadataHealth.needsReview === 0 ? 'ok' : 'warn'}
                />
            </section>

            {metadataHealth.settings?.lastError ? (
                <Notice tone="warn" title="Last metadata error">
                    {metadataHealth.settings.lastError}
                </Notice>
            ) : null}

            <div className="mb-5">
                <AssistantSettings csrf={await getCsrfToken()} />
            </div>

            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
                <section className="surface-panel p-5">
                    <FormHeader
                        title="Single-tenant operators"
                        detail="Create named operators for audit identity or rotate an operator token."
                    />
                    <form action={addOperator} className="mt-4 grid gap-3 md:grid-cols-2">
                        <Field label="Operator handle">
                            <input
                                name="handle"
                                required
                                placeholder="operator-handle"
                                className="px-3 py-2 text-sm font-normal"
                            />
                        </Field>
                        <Field label="Display name">
                            <input
                                name="display_name"
                                required
                                placeholder="Display name"
                                className="px-3 py-2 text-sm font-normal"
                            />
                        </Field>
                        <Field label="Role">
                            <select
                                name="role"
                                defaultValue="operator"
                                className="px-3 py-2 text-sm font-normal"
                            >
                                <option value="operator">Operator</option>
                                <option value="admin">Admin</option>
                            </select>
                        </Field>
                        <Field label="Initial or rotated token">
                            <input
                                name="token"
                                type="password"
                                required
                                placeholder="Secret token"
                                className="px-3 py-2 text-sm font-normal"
                            />
                        </Field>
                        <div className="md:col-span-2">
                            <SubmitButton className="btn-primary w-full" pendingLabel="Saving...">
                                Create or rotate operator
                            </SubmitButton>
                        </div>
                    </form>

                    <div className="mt-5 divide-y divide-line overflow-hidden rounded-lg border border-line bg-panel-soft">
                        {operators.map((operator) => (
                            <div
                                key={operator.id}
                                className="grid gap-2 px-3.5 py-3 text-sm md:grid-cols-[minmax(0,1fr)_110px_100px] md:items-center"
                            >
                                <span className="truncate font-semibold text-ink">
                                    {operator.displayName}{' '}
                                    <span className="font-technical text-xs font-normal text-muted">
                                        ({operator.handle})
                                    </span>
                                </span>
                                <span className="font-technical text-xs uppercase text-muted">
                                    {operator.role}
                                </span>
                                <div className="md:flex md:justify-end">
                                    <StatusPill status={operator.status} />
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="surface-panel h-fit p-5">
                    <FormHeader
                        title="Automatic metadata"
                        detail="Public media refresh runs daily at 04:15 in batches of 25 with concurrency 3. Manual refresh is available from Asset Library."
                    />
                    <p className="mt-4 rounded-md border border-line bg-panel-soft px-3.5 py-2.5 text-xs leading-5 text-muted">
                        No external provider account, SDK, token, or secret is required.
                    </p>
                </section>
            </div>
        </AdminShell>
    );
}

function textValue(value: unknown) {
    return value === null || value === undefined ? '' : String(value);
}
