'use client';

import { Globe, RefreshCw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

type ApiResult = {
    assetId: string;
    created: boolean;
    status: string;
    metadataStatus: string;
    error?: string;
};

export function PublicUrlAssetForm() {
    const router = useRouter();
    const [url, setUrl] = useState('');
    const [pending, setPending] = useState(false);
    const [message, setMessage] = useState<string | null>(null);
    const [isError, setIsError] = useState(false);

    async function submit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setPending(true);
        setMessage(null);
        setIsError(false);

        try {
            const csrf = await fetch('/api/csrf', { cache: 'no-store' }).then(
                async (response) => (await response.json()) as { csrfToken: string },
            );
            const response = await fetch('/api/assets/from-url', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-csrf-token': csrf.csrfToken,
                },
                body: JSON.stringify({ url }),
            });
            const result = (await response.json()) as ApiResult;

            if (!response.ok) {
                throw new Error(result.error || `Request failed: ${response.status}`);
            }
            setUrl('');
            setMessage(
                result.status === 'ready'
                    ? result.created
                        ? 'Public video added and verified.'
                        : 'Existing asset refreshed.'
                    : 'Saved for review. Metadata error is visible in Library.',
            );
            router.refresh();
        } catch (error) {
            setIsError(true);
            setMessage(error instanceof Error ? error.message : 'Could not add public video');
        } finally {
            setPending(false);
        }
    }

    return (
        <form onSubmit={submit} className="surface-panel p-4">
            <div className="flex items-center gap-2">
                <Globe size={16} className="text-accent-positive" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-ink">Add public video</h2>
            </div>
            <p className="mt-1 text-xs leading-5 text-muted">
                Paste a public page, direct file, HLS, or embed URL. No provider account required.
            </p>
            <div className="mt-4 grid gap-3">
                <label className="grid gap-1.5 text-xs font-semibold text-ink/85">
                    Source URL
                    <input
                        type="url"
                        required
                        value={url}
                        onChange={(event) => setUrl(event.target.value)}
                        placeholder="https://provider.example/video"
                        className="min-w-0 w-full px-3 py-2 font-technical text-sm font-normal"
                    />
                </label>
                <button type="submit" disabled={pending} className="btn-primary w-full sm:w-auto">
                    {pending ? 'Checking…' : 'Add video'}
                </button>
            </div>
            {message ? (
                <p
                    role="status"
                    aria-live="polite"
                    className={[
                        'mt-3 rounded-lg border px-3 py-2 text-xs font-semibold',
                        isError
                            ? 'border-danger-line bg-danger-soft text-danger-strong'
                            : 'border-success-line bg-success-soft text-success-strong',
                    ].join(' ')}
                >
                    {message}
                </p>
            ) : null}
        </form>
    );
}

export function RefreshAssetButton({ assetId }: { assetId: string }) {
    const router = useRouter();
    const [pending, setPending] = useState(false);

    async function refresh() {
        setPending(true);

        try {
            const csrf = await fetch('/api/csrf', { cache: 'no-store' }).then(
                async (response) => (await response.json()) as { csrfToken: string },
            );
            await fetch(`/api/media/assets/${assetId}/refresh`, {
                method: 'POST',
                headers: { 'x-csrf-token': csrf.csrfToken },
            });
            router.refresh();
        } finally {
            setPending(false);
        }
    }

    return (
        <button
            type="button"
            onClick={refresh}
            disabled={pending}
            className="btn-secondary min-h-8 px-2.5 text-xs"
        >
            <RefreshCw size={12} className={pending ? 'animate-spin' : ''} aria-hidden="true" />
            {pending ? 'Refreshing…' : 'Refresh metadata'}
        </button>
    );
}
