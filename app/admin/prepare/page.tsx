import { redirect } from 'next/navigation';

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
    const target = '/admin/assets';
    redirect(`${target}${query.size ? `?${query}` : ''}`);
}
