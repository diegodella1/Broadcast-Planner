'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { libraryTypes } from '@/lib/media/library-fields';
export function LibraryAssetActions({
    id,
    title,
    csrf,
    fallback,
    fallbackReason,
    assetType,
    description,
    orientation,
    mediaKind,
    updatedAt,
}: {
    id: string;
    title: string;
    csrf: string;
    fallback: boolean;
    fallbackReason: string | null;
    assetType: string;
    description: string;
    orientation: string;
    mediaKind: string;
    updatedAt: string;
}) {
    const router = useRouter();
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState('');
    const [confirmDelete, setConfirmDelete] = useState(false);
    async function act(
        action: 'delete' | 'set-fallback' | 'remove-fallback' | 'edit',
        fields: Record<string, unknown> = {},
    ) {
        setBusy(true);
        setMessage('');

        try {
            const response = await fetch('/api/assets/manage', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
                body: JSON.stringify({ id, action, ...fields }),
            });
            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error);
            }

            if (action === 'delete') {
                router.replace('/admin/assets?deleted=1');
            } else {
                setMessage(
                    action === 'edit'
                        ? 'Asset saved.'
                        : action === 'set-fallback'
                          ? 'Fallback video saved. Verify it in Output before going on air.'
                          : 'Video removed from fallback.',
                );
                router.refresh();
            }
        } catch (error) {
            setMessage(error instanceof Error ? error.message : 'Action failed.');
        } finally {
            setBusy(false);
            setConfirmDelete(false);
        }
    }

    return (
        <section className="mt-5 grid gap-3 border-t border-line pt-4" aria-label="Asset actions">
            <details>
                <summary className="cursor-pointer font-semibold">Edit asset</summary>
                <form
                    className="mt-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        const data = new FormData(event.currentTarget);
                        void act('edit', {
                            title: String(data.get('title') ?? ''),
                            description: String(data.get('description') ?? ''),
                            assetType: String(data.get('assetType')),
                            orientation: String(data.get('orientation')),
                            updatedAt,
                        });
                    }}
                >
                    <fieldset disabled={busy} className="grid gap-3 text-sm">
                        <label>
                            Title
                            <input
                                name="title"
                                required
                                maxLength={200}
                                defaultValue={title}
                                className="mt-1 w-full border border-line px-3 py-2"
                            />
                        </label>
                        <label>
                            Asset type
                            <select
                                name="assetType"
                                defaultValue={fallback ? 'fallback' : assetType}
                                className="mt-1 w-full border border-line px-3 py-2"
                            >
                                {libraryTypes(mediaKind).map((type) => (
                                    <option key={type} value={type}>
                                        {type === 'ad'
                                            ? 'Ad'
                                            : type[0]?.toUpperCase() + type.slice(1)}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label>
                            Description
                            <textarea
                                name="description"
                                maxLength={2000}
                                defaultValue={description}
                                className="mt-1 w-full border border-line px-3 py-2"
                            />
                        </label>
                        <label>
                            Presentation
                            <select
                                name="orientation"
                                defaultValue={orientation}
                                className="mt-1 w-full border border-line px-3 py-2"
                            >
                                <option value="auto">Auto</option>
                                <option value="horizontal">Fit</option>
                                <option value="vertical">Vertical with blurred background</option>
                            </select>
                        </label>
                        <p className="text-xs text-muted">
                            Choosing Fallback selects the silent video loop. Choosing another type
                            removes this asset from fallback. File format, duration and verification
                            status are detected from the media.
                        </p>
                        <button className="btn-primary" type="submit">
                            {busy ? 'Saving…' : 'Save asset'}
                        </button>
                    </fieldset>
                </form>
            </details>
            <hr className="border-line" />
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
