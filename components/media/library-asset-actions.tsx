'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
export function LibraryAssetActions({
    id,
    title,
    csrf,
    fallback,
    fallbackReason,
}: {
    id: string;
    title: string;
    csrf: string;
    fallback: boolean;
    fallbackReason: string | null;
}) {
    const router = useRouter();
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState('');
    const [confirmDelete, setConfirmDelete] = useState(false);
    async function act(action: 'delete' | 'set-fallback' | 'remove-fallback') {
        setBusy(true);
        setMessage('');

        try {
            const response = await fetch('/api/assets/manage', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
                body: JSON.stringify({ id, action }),
            });
            const result = await response.json();

            if (!response.ok) {throw new Error(result.error);}

            if (action === 'delete') {router.replace('/admin/assets?deleted=1');}
            else
                {setMessage(
                    action === 'set-fallback'
                        ? 'Fallback video saved. Verify it in Output before going on air.'
                        : 'Video removed from fallback.',
                );}
            router.refresh();
        } catch (error) {
            setMessage(error instanceof Error ? error.message : 'Action failed.');
        } finally {
            setBusy(false);
            setConfirmDelete(false);
        }
    }

    return (
        <section className="mt-5 grid gap-3 border-t border-line pt-4" aria-label="Asset actions">
            <h3 className="font-semibold">Fallback video</h3>
            <p className="text-xs text-muted">
                Plays in a silent loop when scheduled content is unavailable. Choosing a video
                replaces the previous selected loop; it does not move scheduled blocks.
            </p>
            {fallback ? (
                <>
                    <p className="text-sm text-success">Selected for fallback</p>
                    <button
                        className="btn-secondary"
                        disabled={busy}
                        onClick={() => void act('remove-fallback')}
                    >
                        Remove from fallback
                    </button>
                </>
            ) : (
                <>
                    <button
                        className="btn-secondary"
                        disabled={busy || Boolean(fallbackReason)}
                        onClick={() => void act('set-fallback')}
                    >
                        Use as fallback video
                    </button>
                    {fallbackReason ? <p className="text-xs text-muted">{fallbackReason}</p> : null}
                </>
            )}
            <a className="text-sm underline" href="/admin/slides">
                Build a fallback sequence with images, slides or sound
            </a>
            <a className="text-sm underline" href="/admin/output">
                Open Output to verify playback
            </a>
            <hr className="border-line" />
            {confirmDelete ? (
                <div role="alert" className="grid gap-2 text-sm">
                    <p>
                        Delete “{title}” permanently? Uploaded files are removed from storage. This
                        cannot be undone.
                    </p>
                    <button
                        className="btn-secondary"
                        disabled={busy}
                        onClick={() => void act('delete')}
                    >
                        Confirm delete
                    </button>
                    <button
                        className="btn-secondary"
                        disabled={busy}
                        onClick={() => setConfirmDelete(false)}
                    >
                        Cancel
                    </button>
                </div>
            ) : (
                <button
                    className="btn-secondary text-danger-strong"
                    disabled={busy || fallback}
                    onClick={() => setConfirmDelete(true)}
                >
                    Delete asset
                </button>
            )}
            {fallback ? (
                <p className="text-xs text-muted">Remove from fallback before deleting.</p>
            ) : null}
            <p role="status" className="text-sm">
                {message}
            </p>
        </section>
    );
}
