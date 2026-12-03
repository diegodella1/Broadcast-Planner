import { CheckCircle2, Circle } from 'lucide-react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

export async function BroadcastReadiness({
    date,
    contentReady,
    scheduleReady,
    fallbackReady,
    active,
    receiverVerified,
}: {
    date: string;
    contentReady: boolean;
    scheduleReady: boolean;
    fallbackReady: boolean;
    active: boolean;
    receiverVerified: boolean;
}) {
    const t = await getTranslations('linear');
    const steps = [
        { label: t('content'), done: contentReady, href: `/admin/assets?date=${date}` },
        { label: t('schedule'), done: scheduleReady, href: `/admin/schedule/${date}` },
        { label: t('fallback'), done: fallbackReady, href: '/admin/slides#fallback-sets' },
        { label: t('verify'), done: receiverVerified, href: '/admin/output' },
        { label: t('activate'), done: active, href: `/admin/schedule/${date}` },
    ];
    const completed = steps.filter((step) => step.done).length;

    return (
        <section className="surface-panel mb-5 p-5" aria-label={t('checklist')}>
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <p className="eyebrow text-accent-positive">Preflight</p>
                    <h2 className="mt-0.5 font-display text-lg font-semibold text-ink">
                        {t('checklist')}
                    </h2>
                </div>
                <span className="rounded-md border border-line bg-panel-soft px-2.5 py-1 font-technical text-xs font-semibold text-muted">
                    {completed}/{steps.length}
                </span>
            </div>
            <ol className="mt-4 grid gap-2.5 md:grid-cols-5">
                {steps.map((step, index) => (
                    <li key={step.label}>
                        <Link
                            href={step.href}
                            className={[
                                'flex h-full flex-col justify-between gap-2.5 rounded-lg border p-3.5 transition-colors',
                                step.done
                                    ? 'border-success-line/50 bg-success-soft/20 hover:border-success-line'
                                    : 'border-line bg-panel-soft/70 hover:border-line-strong hover:bg-surface-high',
                            ].join(' ')}
                        >
                            <div className="flex items-start justify-between gap-2">
                                <span className="font-display text-sm font-semibold text-ink">
                                    {index + 1}. {step.label}
                                </span>
                                {step.done ? (
                                    <CheckCircle2
                                        size={15}
                                        className="mt-0.5 shrink-0 text-success-strong"
                                        aria-hidden="true"
                                    />
                                ) : (
                                    <Circle
                                        size={15}
                                        className="mt-0.5 shrink-0 text-subtle"
                                        aria-hidden="true"
                                    />
                                )}
                            </div>
                            <span
                                className={[
                                    'font-technical text-[11px] font-semibold uppercase tracking-wider',
                                    step.done ? 'text-success-strong' : 'text-muted',
                                ].join(' ')}
                            >
                                {step.done ? t('ready') : t('pending')}
                            </span>
                        </Link>
                    </li>
                ))}
            </ol>
            <p className="mt-3 text-xs leading-5 text-muted">{t('checkReceiver')}</p>
        </section>
    );
}
