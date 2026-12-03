'use client';

import { AlertTriangle, X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';

import type { ReactNode } from 'react';

export type ConfirmDialogProps = {
    open: boolean;
    title: string;
    description: ReactNode;
    confirmLabel?: string;
    cancelLabel?: string;
    tone?: 'danger' | 'primary';
    pending?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
};

export function ConfirmDialog({
    open,
    title,
    description,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    tone = 'danger',
    pending = false,
    onConfirm,
    onCancel,
}: ConfirmDialogProps) {
    const titleId = useId();
    const descId = useId();
    const dialogRef = useRef<HTMLDivElement>(null);
    const onCancelRef = useRef(onCancel);

    useEffect(() => {
        onCancelRef.current = onCancel;
    }, [onCancel]);

    useEffect(() => {
        if (!open) {
            return;
        }
        const previouslyFocused = document.activeElement as HTMLElement | null;
        const dialog = dialogRef.current;
        const focusable = dialog?.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        (focusable?.[0] ?? dialog)?.focus();

        function onKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                event.preventDefault();
                onCancelRef.current();

                return;
            }

            if (event.key !== 'Tab' || !dialog) {
                return;
            }
            const nodes = Array.from(
                dialog.querySelectorAll<HTMLElement>(
                    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
                ),
            );

            if (!nodes.length) {
                event.preventDefault();

                return;
            }
            const first = nodes[0]!;
            const last = nodes[nodes.length - 1]!;

            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        }

        document.addEventListener('keydown', onKeyDown);

        return () => {
            document.removeEventListener('keydown', onKeyDown);
            previouslyFocused?.focus();
        };
    }, [open]);

    if (!open) {
        return null;
    }

    return (
        <div
            className="fixed inset-0 z-[60] grid place-items-center bg-black/75 p-4 backdrop-blur-sm"
            role="presentation"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !pending) {
                    onCancel();
                }
            }}
        >
            <div
                ref={dialogRef}
                role="alertdialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={descId}
                tabIndex={-1}
                className="w-full max-w-md rounded-lg border border-line-strong bg-surface p-5 shadow-elevated"
            >
                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                        <span
                            className={
                                tone === 'danger'
                                    ? 'grid h-9 w-9 shrink-0 place-items-center rounded-md border border-danger-line bg-danger-soft text-danger-strong'
                                    : 'grid h-9 w-9 shrink-0 place-items-center rounded-md border border-info-line bg-info-soft text-info-strong'
                            }
                        >
                            <AlertTriangle size={18} aria-hidden="true" />
                        </span>
                        <div>
                            <h2
                                id={titleId}
                                className="font-display text-lg font-semibold text-ink"
                            >
                                {title}
                            </h2>
                            <div id={descId} className="mt-1.5 text-sm leading-6 text-muted">
                                {description}
                            </div>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={pending}
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-line bg-panel-soft text-muted hover:border-line-strong hover:text-ink"
                        aria-label={cancelLabel}
                    >
                        <X size={15} aria-hidden="true" />
                    </button>
                </div>
                <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-line pt-4">
                    <button
                        type="button"
                        className="btn-secondary"
                        disabled={pending}
                        onClick={onCancel}
                    >
                        {cancelLabel}
                    </button>
                    <button
                        type="button"
                        className={tone === 'danger' ? 'btn-live' : 'btn-primary'}
                        disabled={pending}
                        onClick={onConfirm}
                    >
                        {pending ? '...' : confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}
