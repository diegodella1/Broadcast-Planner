'use client';

import { AlertTriangle, Play, RadioTower, Save, Square } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { StatusPill } from '@/components/ui/status-pill';

type Status = {
    enabled: boolean;
    configured: boolean;
    state: string;
    destinationHost?: string;
    error?: string;
    desired?: string;
    canConfigure?: boolean;
};

export function DirectOutputPanel({ csrf }: { csrf: string }) {
    const t = useTranslations('linear');
    const [status, setStatus] = useState<Status | null>(null);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [confirmAction, setConfirmAction] = useState<'start' | 'stop' | null>(null);

    useEffect(() => {
        let cancelled = false;
        let pending = false;
        const controller = new AbortController();
        const refresh = () => {
            if (pending) {
                return Promise.resolve();
            }
            pending = true;

            return fetch('/api/output/direct', {
                signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
            })
                .then((r) => {
                    if (!r.ok) {
                        throw new Error('Status unavailable');
                    }

                    return r.json();
                })
                .then((data) => {
                    if (!cancelled) {
                        setStatus(data);
                    }
                })
                .catch(() => {
                    if (!cancelled) {
                        setError(t('statusError'));
                    }
                })
                .finally(() => {
                    pending = false;
                });
        };
        void refresh();
        const timer = setInterval(refresh, 4000);

        return () => {
            cancelled = true;
            clearInterval(timer);
            controller.abort();
        };
    }, [t]);

    async function send(action: string, form?: HTMLFormElement) {
        setBusy(true);
        setError('');

        try {
            const fields = form ? Object.fromEntries(new FormData(form)) : {};
            const response = await fetch('/api/output/direct', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
                body: JSON.stringify({ action, ...fields }),
            });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(t('requestError'));
            }
            setStatus(data);
            setConfirmAction(null);
            form?.reset();
        } catch (e) {
            setError(e instanceof Error ? e.message : t('requestError'));
        } finally {
            setBusy(false);
        }
    }

    const statusLabel = status
        ? t(`status_${status.enabled && !status.configured ? 'unconfigured' : status.state}`)
        : t('loading');
    const pillState =
        status?.state === 'streaming' || status?.state === 'running'
            ? 'on_air'
            : status?.enabled && status.configured
              ? 'ready'
              : status?.enabled
                ? 'warn'
                : 'draft';

    return (
        <section className="surface-panel my-5 p-5" aria-label={t('directTitle')}>
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
                <div>
                    <p className="eyebrow text-accent-positive">Encoder</p>
                    <h2 className="mt-1 flex items-center gap-2 font-display text-xl font-semibold tracking-tight text-ink">
                        <RadioTower size={18} className="text-accent-positive" aria-hidden="true" />
                        {t('directTitle')}
                    </h2>
                    <p className="mt-1 text-sm text-muted">{t('directDescription')}</p>
                </div>
                <StatusPill status={pillState} label={statusLabel} />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-panel-soft px-3.5 py-2.5 text-sm">
                <p role="status" className="font-medium text-ink">
                    {statusLabel}
                    {status?.destinationHost ? (
                        <span className="ml-2 font-technical text-xs text-info-strong">
                            · {status.destinationHost}
                        </span>
                    ) : null}
                </p>
                <p className="font-technical text-[11px] text-muted">{t('profile')}</p>
            </div>

            {error || status?.error ? (
                <div
                    role="alert"
                    className="mt-3 flex items-start gap-2 rounded-lg border border-danger-line bg-danger-soft px-3.5 py-2.5 text-sm font-medium text-danger-strong"
                >
                    <AlertTriangle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{error || (status?.error ? t(`error_${status.error}`) : '')}</span>
                </div>
            ) : null}

            <p className="mt-3 text-xs leading-5 text-muted">{t('receiverNote')}</p>

            {status?.enabled ? (
                <div className="mt-4 space-y-4">
                    {status.canConfigure ? (
                        <form
                            onSubmit={(event) => {
                                event.preventDefault();
                                void send('configure', event.currentTarget);
                            }}
                            className="grid gap-3 rounded-lg border border-line bg-panel-soft p-4 sm:grid-cols-2"
                        >
                            <label className="grid gap-1.5 text-xs font-semibold text-ink/85">
                                {t('endpoint')}
                                <input
                                    aria-label={t('endpoint')}
                                    autoComplete="off"
                                    spellCheck={false}
                                    type="url"
                                    name="endpoint"
                                    placeholder="rtmps://server/live"
                                    required
                                    className="px-3 py-2 font-technical text-sm font-normal"
                                />
                            </label>
                            <label className="grid gap-1.5 text-xs font-semibold text-ink/85">
                                {t('key')}
                                <input
                                    aria-label={t('key')}
                                    name="key"
                                    type="password"
                                    autoComplete="new-password"
                                    placeholder={t('key')}
                                    required
                                    className="px-3 py-2 font-technical text-sm font-normal"
                                />
                            </label>
                            <div className="sm:col-span-2">
                                <button
                                    type="submit"
                                    className="btn-secondary"
                                    disabled={busy || status.desired === 'running'}
                                >
                                    <Save size={14} aria-hidden="true" />
                                    {t('save')}
                                </button>
                            </div>
                        </form>
                    ) : null}

                    <div className="flex flex-wrap gap-2.5">
                        <button
                            type="button"
                            className="btn-primary"
                            disabled={busy || !status.configured || status.desired === 'running'}
                            onClick={() => setConfirmAction('start')}
                        >
                            <Play size={14} aria-hidden="true" />
                            {t('start')}
                        </button>
                        <button
                            type="button"
                            className="btn-danger"
                            disabled={busy || status.desired === 'stopped'}
                            onClick={() => setConfirmAction('stop')}
                        >
                            <Square size={14} aria-hidden="true" />
                            {t('stop')}
                        </button>
                    </div>
                </div>
            ) : (
                <div className="mt-4 rounded-lg border border-line bg-panel-soft px-4 py-3 text-xs leading-5 text-muted">
                    {t('disabledHelp')}
                </div>
            )}

            <ConfirmDialog
                open={confirmAction === 'start'}
                title={t('start')}
                description={t('confirmStart')}
                confirmLabel={t('start')}
                tone="primary"
                pending={busy}
                onCancel={() => setConfirmAction(null)}
                onConfirm={() => void send('start')}
            />
            <ConfirmDialog
                open={confirmAction === 'stop'}
                title={t('stop')}
                description={t('confirmStop')}
                confirmLabel={t('stop')}
                tone="danger"
                pending={busy}
                onCancel={() => setConfirmAction(null)}
                onConfirm={() => void send('stop')}
            />
        </section>
    );
}
