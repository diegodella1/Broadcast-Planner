'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';

export function ScheduleContentLink({
    slideId,
    defaultDate,
    ready,
}: {
    slideId: string;
    defaultDate: string;
    ready: boolean;
}) {
    const search = useSearchParams();
    const t = useTranslations('linear');
    const selected = search.get('date');
    const date = selected && /^\d{4}-\d{2}-\d{2}$/.test(selected) ? selected : defaultDate;

    if (!ready) {
        return null;
    }

    return (
        <Link
            className="btn-secondary min-h-8 text-xs"
            href={`/admin/schedule/${date}?slide=${encodeURIComponent(slideId)}`}
        >
            {t('schedule')}
        </Link>
    );
}
