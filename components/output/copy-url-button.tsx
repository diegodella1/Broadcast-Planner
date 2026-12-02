'use client';

import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

import { useToast } from '@/components/ui/toast';

export function CopyUrlButton({
    href,
    label = 'Copy OBS URL',
}: {
    href: string;
    label?: string;
}) {
    const [copied, setCopied] = useState(false);
    const { notify } = useToast();

    async function handleCopy() {
        const absoluteUrl =
            typeof window !== 'undefined' ? new URL(href, window.location.origin).toString() : href;

        try {
            await navigator.clipboard.writeText(absoluteUrl);
            setCopied(true);
            notify('Capture URL copied to clipboard', 'ok');
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            notify('Could not copy URL automatically', 'warn');
        }
    }

    return (
        <button type="button" className="btn-secondary" onClick={() => void handleCopy()}>
            {copied ? (
                <Check size={14} className="text-success-strong" aria-hidden="true" />
            ) : (
                <Copy size={14} aria-hidden="true" />
            )}
            <span>{copied ? 'Copied' : label}</span>
        </button>
    );
}
