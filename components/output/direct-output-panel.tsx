'use client';
import { useEffect, useState } from 'react';
type Status = {
    enabled: boolean;
    configured: boolean;
    state: string;
    destinationHost?: string;
    error?: string;
    desired?: string;
};
export function DirectOutputPanel({ csrf }: { csrf: string }) {
    const [status, setStatus] = useState<Status | null>(null);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    useEffect(() => {
        let cancelled = false;
        const refresh = () =>
            fetch('/api/output/direct')
                .then((r) => r.json())
                .then((data) => {
                    if (!cancelled) {
                        setStatus(data);
                    }
                })
                .catch(() => {
                    if (!cancelled) {
                        setError('Encoder status unavailable. Browser output remains independent.');
                    }
                });
        void refresh();
        const timer = setInterval(refresh, 4000);

        return () => {
            cancelled = true;
            clearInterval(timer);
        };
    }, []);
    async function send(action: string, form?: HTMLFormElement) {
        setBusy(true);
        setError('');

        try {
            const fields = form ? Object.fromEntries(new FormData(form)) : {};
            const response = await fetch('/api/output/direct', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
                body: JSON.stringify({ action, ...fields }),
            });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error);
            }
            setStatus(data);
            form?.reset();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Request failed');
        } finally {
            setBusy(false);
        }
    }

    return (
        <section className="surface-panel my-5 space-y-3 p-5" aria-label="Direct RTMPS output">
            <h2 className="text-xl font-semibold">Direct RTMPS output</h2>
            <p>
                Separate encoder of the complete browser output. One approved test receiver. Browser
                capture stays available.
            </p>
            <p role="status">
                {status?.state ?? 'Loading'}{' '}
                {status?.destinationHost ? `· ${status.destinationHost}` : ''}
            </p>
            {error || status?.error ? <p role="alert">{error || status?.error}</p> : null}
            {status?.enabled ? (
                <>
                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                            void send('configure', event.currentTarget);
                        }}
                        className="flex flex-wrap gap-2"
                    >
                        <input
                            aria-label="RTMPS endpoint"
                            name="endpoint"
                            placeholder="rtmps://approved-host/live"
                            required
                            className="border border-line p-2"
                        />
                        <input
                            aria-label="Stream key"
                            name="key"
                            type="password"
                            autoComplete="new-password"
                            placeholder="Stream key (never returned)"
                            required
                            className="border border-line p-2"
                        />
                        <button
                            className="btn-secondary"
                            disabled={busy || status.desired === 'running'}
                        >
                            Save destination
                        </button>
                    </form>
                    <div className="flex gap-3">
                        <button
                            className="btn-primary"
                            disabled={busy || !status.configured || status.desired === 'running'}
                            onClick={() => {
                                if (window.confirm('Start the approved RTMPS test destination?')) {
                                    void send('start');
                                }
                            }}
                        >
                            Start direct output
                        </button>
                        <button
                            className="btn-secondary"
                            disabled={busy || status.desired === 'stopped'}
                            onClick={() => send('stop')}
                        >
                            Stop direct output
                        </button>
                    </div>
                </>
            ) : (
                <p>
                    Disabled. An administrator must provision an independent encoder and authorize a
                    test receiver first.
                </p>
            )}
        </section>
    );
}
