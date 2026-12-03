'use client';

import {
    AlertTriangle,
    ArrowUpRight,
    CheckCircle2,
    Pencil,
    ShieldAlert,
    Trash2,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { StatusPill } from '@/components/ui/status-pill';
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
    const [isError, setIsError] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);

    async function act(
        action: 'delete' | 'set-fallback' | 'remove-fallback' | 'edit',
        fields: Record<string, unknown> = {},
    ) {
        setBusy(true);
        setMessage('');
        setIsError(false);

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
            setIsError(true);
            setMessage(error instanceof Error ? error.message : 'Action failed.');
        } finally {
            setBusy(false);
            setConfirmDelete(false);
        }
    }

    return (
        <section className="mt-5 grid gap-4 border-t border-line pt-4" aria-label="Asset actions">
            <details className="rounded-lg border border-line bg-panel-soft p-3.5">
                <summary className="flex cursor-pointer items-center gap-2 font-display text-sm font-semibold text-ink">
                    <Pencil size={14} className="text-accent-positive" aria-hidden="true" />
                    Edit asset
                </summary>
                <form
                    className="mt-3.5 border-t border-line pt-3.5"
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
                        <label className="grid gap-1.5 text-xs font-semibold text-ink/85">
                            Title
                            <input
                                name="title"
                                required
                                maxLength={200}
                                defaultValue={title}
                                className="w-full px-3 py-2 text-sm font-normal"
                            />
                        </label>
                        <label className="grid gap-1.5 text-xs font-semibold text-ink/85">
                            Asset type
                            <select
                                name="assetType"
                                defaultValue={fallback ? 'fallback' : assetType}
                                className="w-full px-3 py-2 text-sm font-normal"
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
                        <label className="grid gap-1.5 text-xs font-semibold text-ink/85">
                            Description
                            <textarea
                                name="description"
                                maxLength={2000}
                                defaultValue={description}
                                className="min-h-20 w-full px-3 py-2 text-sm font-normal"
                            />
                        </label>
                        <label className="grid gap-1.5 text-xs font-semibold text-ink/85">
                            Presentation
                            <select
                                name="orientation"
                                defaultValue={orientation}
                                className="w-full px-3 py-2 text-sm font-normal"
                            >
                                <option value="auto">Auto</option>
                                <option value="horizontal">Fit</option>
                                <option value="vertical">Vertical with blurred background</option>
                            </select>
                        </label>
                        <p className="text-xs leading-5 text-muted">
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

            <div className="grid gap-3 rounded-lg border border-line bg-panel-soft p-3.5">
                <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-semibold text-ink">Fallback video</h3>
                    <StatusPill
                        status={fallback ? 'ready' : 'draft'}
                        label={fallback ? 'Active fallback' : 'Not selected'}
                    />
                </div>
                <p className="text-xs leading-5 text-muted">
                    Plays in a silent loop when scheduled content is unavailable. Choosing a video
                    replaces the previous selected loop; it does not move scheduled blocks.
                </p>
                {fallback ? (
                    <div className="grid gap-2">
                        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-success-strong">
                            <CheckCircle2 size={14} aria-hidden="true" />
                            Selected for fallback
                        </p>
                        <button
                            type="button"
                            className="btn-secondary"
                            disabled={busy}
                            onClick={() => void act('remove-fallback')}
                        >
                            Remove from fallback
                        </button>
                    </div>
                ) : (
                    <div className="grid gap-2">
                        <button
                            type="button"
                            className="btn-secondary"
                            disabled={busy || Boolean(fallbackReason)}
                            onClick={() => void act('set-fallback')}
                        >
                            Use as fallback video
                        </button>
                        {fallbackReason ? (
                            <p className="text-xs text-muted">{fallbackReason}</p>
                        ) : null}
                    </div>
                )}

                <div className="grid gap-1.5 border-t border-line pt-2.5 text-xs">
                    <a
                        className="inline-flex items-center justify-between rounded-md px-2 py-1.5 font-medium text-muted hover:bg-surface hover:text-ink"
                        href="/admin/slides"
                    >
                        <span>Build a fallback sequence with images, slides or sound</span>
                        <ArrowUpRight size={13} className="shrink-0" aria-hidden="true" />
                    </a>
                    <a
                        className="inline-flex items-center justify-between rounded-md px-2 py-1.5 font-medium text-muted hover:bg-surface hover:text-ink"
                        href="/admin/output"
                    >
                        <span>Open Output to verify playback</span>
                        <ArrowUpRight size={13} className="shrink-0" aria-hidden="true" />
                    </a>
                </div>
            </div>

            <div className="grid gap-2.5 rounded-lg border border-danger-line/40 bg-panel-soft p-3.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-danger-strong">
                    <ShieldAlert size={14} aria-hidden="true" />
                    Danger zone
                </div>
                {confirmDelete ? (
                    <div
                        role="alert"
                        className="grid gap-2.5 rounded-md border border-danger-line bg-danger-soft p-3 text-xs text-danger-strong"
                    >
                        <p className="flex items-start gap-2 leading-5">
                            <AlertTriangle
                                size={14}
                                className="mt-0.5 shrink-0"
                                aria-hidden="true"
                            />
                            <span>
                                Delete “{title}” permanently? Uploaded files are removed from
                                storage. This cannot be undone.
                            </span>
                        </p>
                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                className="btn-live min-h-9 px-3 text-xs"
                                disabled={busy}
                                onClick={() => void act('delete')}
                            >
                                Confirm delete
                            </button>
                            <button
                                type="button"
                                className="btn-secondary min-h-9 px-3 text-xs"
                                disabled={busy}
                                onClick={() => setConfirmDelete(false)}
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                ) : (
                    <button
                        type="button"
                        className="btn-danger"
                        disabled={busy || fallback}
                        onClick={() => setConfirmDelete(true)}
                    >
                        <Trash2 size={14} aria-hidden="true" />
                        Delete asset
                    </button>
                )}
                {fallback ? (
                    <p className="text-xs text-muted">Remove from fallback before deleting.</p>
                ) : null}
            </div>

            <p
                role="status"
                aria-live="polite"
                className={
                    message
                        ? [
                              'rounded-lg border px-3 py-2 text-xs font-semibold',
                              isError
                                  ? 'border-danger-line bg-danger-soft text-danger-strong'
                                  : 'border-success-line bg-success-soft text-success-strong',
                          ].join(' ')
                        : 'sr-only'
                }
            >
                {message}
            </p>
        </section>
    );
}
