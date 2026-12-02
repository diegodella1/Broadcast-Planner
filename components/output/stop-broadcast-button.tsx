'use client';

import { Square } from 'lucide-react';
import { useState, useTransition } from 'react';

import { ConfirmDialog } from '@/components/ui/confirm-dialog';

interface StopBroadcastButtonProps {
    action: () => Promise<void>;
    disabled?: boolean;
    label: string;
    confirmMessage: string;
}

export function StopBroadcastButton({
    action,
    disabled = false,
    label,
    confirmMessage,
}: StopBroadcastButtonProps) {
    const [open, setOpen] = useState(false);
    const [isPending, startTransition] = useTransition();

    function handleConfirm() {
        startTransition(async () => {
            await action();
            setOpen(false);
        });
    }

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                disabled={disabled || isPending}
                className="btn-live w-full justify-center"
            >
                <Square size={14} aria-hidden="true" />
                <span>{isPending ? 'Stopping...' : label}</span>
            </button>

            <ConfirmDialog
                open={open}
                title={label}
                description={confirmMessage}
                confirmLabel={label}
                tone="danger"
                pending={isPending}
                onCancel={() => setOpen(false)}
                onConfirm={handleConfirm}
            />
        </>
    );
}
