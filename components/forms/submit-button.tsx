'use client';

import { Loader2 } from 'lucide-react';
import { useFormStatus } from 'react-dom';

import type { ReactNode } from 'react';

export function SubmitButton({
    children,
    pendingLabel = 'Saving...',
    className = 'btn-primary',
    name,
    value,
    disabled = false,
}: {
    children: ReactNode;
    pendingLabel?: string;
    className?: string;
    name?: string;
    value?: string;
    disabled?: boolean;
}) {
    const { pending } = useFormStatus();
    const isDisabled = disabled || pending;

    return (
        <button
            type="submit"
            name={name}
            value={value}
            className={className}
            disabled={isDisabled}
            aria-disabled={isDisabled}
        >
            {pending ? (
                <>
                    <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                    <span>{pendingLabel}</span>
                </>
            ) : (
                children
            )}
        </button>
    );
}
