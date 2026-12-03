'use client';

import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';

import type { ReactNode } from 'react';

export type SlideOverDrawerProps = {
    open: boolean;
    onClose: () => void;
    label: string;
    eyebrow?: string;
    title?: string;
    subtitle?: string;
    widthClass?: string;
    side?: 'right' | 'left';
    headerExtra?: ReactNode;
    footer?: ReactNode;
    children: ReactNode;
};

export function SlideOverDrawer({
    open,
    onClose,
    label,
    eyebrow,
    title,
    subtitle,
    widthClass = 'max-w-xl',
    side = 'right',
    headerExtra,
    footer,
    children,
}: SlideOverDrawerProps) {
    const dialogRef = useRef<HTMLDivElement>(null);
    const onCloseRef = useRef(onClose);

    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        if (!open) {
            return;
        }
        const dialog = dialogRef.current;
        const previouslyFocused = document.activeElement as HTMLElement | null;

        dialog?.focus();

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                event.preventDefault();
                onCloseRef.current();

                return;
            }

            if (event.key !== 'Tab' || !dialog) {
                return;
            }

            const focusable = Array.from(
                dialog.querySelectorAll<HTMLElement>(
                    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
                ),
            );

            if (!focusable.length) {
                event.preventDefault();

                return;
            }

            const first = focusable[0]!;
            const last = focusable[focusable.length - 1]!;

            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        }

        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            previouslyFocused?.focus();
        };
    }, [open]);

    if (!open) {
        return null;
    }

    return (
        <div
            className={[
                'fixed inset-0 z-50 flex bg-black/75 backdrop-blur-sm',
                side === 'left' ? 'justify-start' : 'justify-end',
            ].join(' ')}
            role="presentation"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
        >
            <div
                ref={dialogRef}
                className={[
                    'flex h-full w-full flex-col bg-surface shadow-elevated',
                    side === 'left' ? 'border-r border-line-strong' : 'border-l border-line-strong',
                    widthClass,
                ].join(' ')}
                role="dialog"
                aria-modal="true"
                aria-label={label}
                tabIndex={-1}
            >
                {title || eyebrow ? (
                    <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line bg-panel-soft px-5 py-4">
                        <div className="min-w-0">
                            {eyebrow ? (
                                <p className="eyebrow text-accent-positive">{eyebrow}</p>
                            ) : null}
                            {title ? (
                                <h2 className="mt-1 truncate font-display text-lg font-semibold text-ink">
                                    {title}
                                </h2>
                            ) : null}
                            {subtitle ? (
                                <p className="mt-1 text-xs leading-5 text-muted">{subtitle}</p>
                            ) : null}
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                            {headerExtra}
                            <button
                                type="button"
                                onClick={onClose}
                                className="grid h-8 w-8 place-items-center rounded-md border border-line bg-surface text-muted hover:border-line-strong hover:bg-surface-high hover:text-ink"
                                aria-label="Close"
                            >
                                <X size={15} aria-hidden="true" />
                            </button>
                        </div>
                    </div>
                ) : null}
                <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
                {footer ? (
                    <div className="shrink-0 border-t border-line bg-panel-soft px-5 py-3.5">
                        {footer}
                    </div>
                ) : null}
            </div>
        </div>
    );
}
