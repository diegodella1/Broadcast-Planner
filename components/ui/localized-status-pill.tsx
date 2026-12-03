import { useTranslations } from 'next-intl';
import { StatusPill as BaseStatusPill } from './status-pill';

export function StatusPill({ status, label }: { status: string; label?: string }) {
    const t = useTranslations('statusLabels');
    const key = status.toLowerCase();
    const translated = label ?? (t.has(key) ? t(key) : status.replaceAll('_', ' '));

    return <BaseStatusPill status={status} label={translated} />;
}
