'use client';

import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { createContext, useCallback, useContext, useMemo, useState } from 'react';

import type { ReactNode } from 'react';

type ToastTone = 'ok' | 'warn' | 'danger' | 'info';

type ToastItem = {
    id: string;
    message: string;
    tone: ToastTone;
};

type ToastContextValue = {
    notify: (message: string, tone?: ToastTone) => void;
};

const ToastContext = createContext<ToastContextValue>({
    notify: () => {},
});

export function useToast() {
    return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
    const [items, setItems] = useState<ToastItem[]>([]);

    const dismiss = useCallback((id: string) => {
        setItems((current) => current.filter((item) => item.id !== id));
    }, []);

    const notify = useCallback(
        (message: string, tone: ToastTone = 'ok') => {
            const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
            setItems((current) => [...current.slice(-3), { id, message, tone }]);
            window.setTimeout(() => dismiss(id), 3800);
        },
        [dismiss],
    );

    const value = useMemo(() => ({ notify }), [notify]);

    return (
        <ToastContext.Provider value={value}>
            {children}
            <div
                aria-live="polite"
                aria-atomic="false"
                className="pointer-events-none fixed bottom-4 right-4 z-[70] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2"
            >
                {items.map((item) => (
                    <div
                        key={item.id}
                        role="status"
                        className={[
                            'pointer-events-auto flex items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm font-medium shadow-elevated backdrop-blur',
                            toastToneClass(item.tone),
                        ].join(' ')}
                    >
                        <ToastIcon tone={item.tone} />
                        <span className="min-w-0 flex-1 leading-5">{item.message}</span>
                        <button
                            type="button"
                            onClick={() => dismiss(item.id)}
                            className="grid h-6 w-6 shrink-0 place-items-center rounded text-current/70 hover:bg-white/10 hover:text-current"
                            aria-label="Dismiss notification"
                        >
                            <X size={14} aria-hidden="true" />
                        </button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}

function ToastIcon({ tone }: { tone: ToastTone }) {
    if (tone === 'ok') {
        return (
            <CheckCircle2 size={16} className="shrink-0 text-success-strong" aria-hidden="true" />
        );
    }

    if (tone === 'warn' || tone === 'danger') {
        return (
            <AlertTriangle
                size={16}
                className={
                    tone === 'danger' ? 'shrink-0 text-danger-strong' : 'shrink-0 text-warn-strong'
                }
                aria-hidden="true"
            />
        );
    }

    return <Info size={16} className="shrink-0 text-info-strong" aria-hidden="true" />;
}

function toastToneClass(tone: ToastTone) {
    switch (tone) {
        case 'ok':
            return 'border-success-line bg-surface/95 text-ink';
        case 'warn':
            return 'border-warn-line bg-surface/95 text-warn-strong';
        case 'danger':
            return 'border-danger-line bg-surface/95 text-danger-strong';
        default:
            return 'border-info-line bg-surface/95 text-ink';
    }
}
