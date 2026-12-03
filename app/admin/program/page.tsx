import { redirect } from 'next/navigation';
import { isoDateInTimezone, PLAYOUT_TIMEZONE } from '@/lib/helpers/time';

export default async function LegacyWorkspace({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const params = await searchParams;
    const query = new URLSearchParams();

    for (const [key, value] of Object.entries(params)) {
        for (const item of Array.isArray(value) ? value : value ? [value] : []) {
            query.append(key, item);
        }
    }
    const date =
        typeof params.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(params.date)
            ? params.date
            : isoDateInTimezone(new Date(), PLAYOUT_TIMEZONE);
    const target = `/admin/schedule/${date}`;
    redirect(`${target}${query.size ? `?${query}` : ''}`);
}
