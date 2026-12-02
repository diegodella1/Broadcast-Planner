'use client';

import { useRef, useState } from 'react';

import { ConfirmDialog } from '@/components/ui/confirm-dialog';

import type { ReactNode } from 'react';

export function ConfirmSubmitButton({
    message,
    title = 'Confirm action',
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    tone = 'danger',
    formAction,
    children,
    className = 'btn-danger',
}: {
    message: string;
    title?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    tone?: 'danger' | 'primary';
    formAction?: (formData: FormData) => void | Promise<void>;
    children: ReactNode;
    className?: string;
}) {
    const [open, setOpen] = useState(false);
    const submitRef = useRef<HTMLButtonElement>(null);

    return (
        <>
            <button
                type="button"
                className={className}
                onClick={() => setOpen(true)}
            >
                {children}
            </button>
            <button
                ref={submitRef}
                type="submit"
                formAction={formAction}
                className="sr-only"
                tabIndex={-1}
                aria-hidden="true"
            />
            <ConfirmDialog
                open={open}
                title={title}
                description={message}
                confirmLabel={confirmLabel}
                cancelLabel={cancelLabel}
                tone={tone}
                onCancel={() => setOpen(false)}
                onConfirm={() => {
                    setOpen(false);
                    submitRef.current?.click();
                }}
            />
        </>
    );
}
