'use client';

import {
    AlertTriangle,
    ArrowLeft,
    Clock,
    Eye,
    EyeOff,
    Radio,
    Send,
    Square,
    Type,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';

import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { StatusPill } from '@/components/ui/status-pill';

type LiveStatus = {
    currentAirDate: string;
    currentTime: string;
    timezone: string;
    active: null | {
        blockId: string;
        title: string;
        startTime: string;
        live: boolean;
        lowerThird: {
            visible: boolean;
            text: string;
            assetUrl: string;
        };
    };
    preview: null | {
        willOverride: boolean;
        affected: Array<{
            id: string;
            title: string;
            startTime: string;
            endTime: string;
            live: boolean;
        }>;
    };
};

const emptyStatus: LiveStatus = {
    currentAirDate: '',
    currentTime: '',
    timezone: '',
    active: null,
    preview: null,
};

export function LiveConsole() {
    const activeBlockRef = useRef<string | null>(null);
    const [status, setStatus] = useState<LiveStatus>(emptyStatus);
    const [timingMode, setTimingMode] = useState<'now' | 'future'>('now');
    const [date, setDate] = useState('');
    const [startTime, setStartTime] = useState('');
    const [title, setTitle] = useState('');
    const [liveSourceType, setLiveSourceType] = useState<'youtube' | 'hls'>('youtube');
    const [liveUrl, setLiveUrl] = useState('');
    const [lowerThirdText, setLowerThirdText] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [pending, setPending] = useState(false);
    const [confirmEndOpen, setConfirmEndOpen] = useState(false);

    const statusUrl = useMemo(() => {
        const params = new URLSearchParams();

        if (timingMode === 'future' && date) {
            params.set('date', date);
        }

        if (timingMode === 'future' && startTime) {
            params.set('startTime', startTime);
        }

        return `/api/live/status${params.size ? `?${params.toString()}` : ''}`;
    }, [date, startTime, timingMode]);

    useEffect(() => {
        if (
            window.location.protocol === 'http:' &&
            !['localhost', '127.0.0.1'].includes(window.location.hostname)
        ) {
            window.location.replace(`https://${window.location.host}${window.location.pathname}`);
        }
    }, []);

    useEffect(() => {
        let cancelled = false;

        async function load() {
            try {
                if (
                    window.location.protocol === 'http:' &&
                    !['localhost', '127.0.0.1'].includes(window.location.hostname)
                ) {
                    return;
                }
                const response = await fetch(statusUrl, { cache: 'no-store' });
                const payload = (await response.json()) as LiveStatus & { error?: string };

                if (cancelled) {
                    return;
                }

                if (!response.ok) {
                    setError(payload.error || 'Could not load live status');

                    return;
                }
                setStatus(payload);

                if (activeBlockRef.current !== payload.active?.blockId) {
                    activeBlockRef.current = payload.active?.blockId ?? null;
                    setLowerThirdText(payload.active?.lowerThird.text || '');
                }

                setDate((current) => current || payload.currentAirDate);
                setStartTime((current) => current || payload.currentTime.slice(0, 5));
            } catch (nextError) {
                if (!cancelled) {
                    setError(
                        nextError instanceof Error
                            ? nextError.message
                            : 'Could not load live status',
                    );
                }
            }
        }

        void load();
        const interval = window.setInterval(() => void load(), 5000);

        return () => {
            cancelled = true;
            window.clearInterval(interval);
        };
    }, [statusUrl]);

    async function sendLive(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setPending(true);
        setMessage('');
        setError('');

        try {
            const response = await fetch('/api/live/schedule', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    date,
                    startTime,
                    title,
                    liveSourceType,
                    liveUrl,
                    timingMode,
                }),
            });
            const payload = (await response.json()) as { ok?: boolean; error?: string };

            if (!response.ok) {
                throw new Error(payload.error || 'Could not send live');
            }
            setMessage('Live sent to output');
            setLiveUrl('');
            await refreshStatus();
        } catch (nextError) {
            setError(nextError instanceof Error ? nextError.message : 'Could not send live');
        } finally {
            setPending(false);
        }
    }

    async function cancelLive() {
        setPending(true);
        setMessage('');
        setError('');

        try {
            const response = await fetch('/api/live/cancel', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({}),
            });
            const payload = (await response.json()) as { ok?: boolean; error?: string };

            if (!response.ok) {
                throw new Error(payload.error || 'Could not cancel live');
            }
            setMessage('Live ended — returning to scheduled programming');
            setConfirmEndOpen(false);
            await refreshStatus();
        } catch (nextError) {
            setError(nextError instanceof Error ? nextError.message : 'Could not cancel live');
        } finally {
            setPending(false);
        }
    }

    async function updateLowerThird(visible: boolean) {
        setPending(true);
        setMessage('');
        setError('');

        try {
            const response = await fetch('/api/live/lower-third', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ visible, text: lowerThirdText }),
            });
            const payload = (await response.json()) as { ok?: boolean; error?: string };

            if (!response.ok) {
                throw new Error(payload.error || 'Could not update lower third');
            }
            setMessage(visible ? 'Lower third updated on air' : 'Lower third hidden');
            await refreshStatus();
        } catch (nextError) {
            setError(
                nextError instanceof Error ? nextError.message : 'Could not update lower third',
            );
        } finally {
            setPending(false);
        }
    }

    async function refreshStatus() {
        const response = await fetch(statusUrl, { cache: 'no-store' });
        const payload = (await response.json()) as LiveStatus;

        if (response.ok) {
            setStatus(payload);
        }
    }

    const affected = status.preview?.affected ?? [];
    const scheduledLabel =
        timingMode === 'now'
            ? `now (${status.currentTime || '--:--:--'})`
            : `${date || '---- -- --'} ${startTime || '--:--'}`;
    const activeLive = status.active?.live ? status.active : null;
    const lowerThirdVisible = activeLive?.lowerThird.visible === true;
    const isBusy = pending;
    const submitLabel = timingMode === 'now' ? 'Send live now' : 'Schedule live';

    return (
        <main className="mx-auto flex min-h-screen max-w-5xl flex-col gap-5 bg-panel px-5 py-6 text-ink">
            <header className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <Link
                        href="/admin"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink"
                    >
                        <ArrowLeft size={13} aria-hidden="true" />
                        Back to Cockpit
                    </Link>
                    <p className="eyebrow mt-2 text-accent-positive">Live control</p>
                    <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink">
                        Live output console
                    </h1>
                </div>
                <div className="flex flex-wrap items-center gap-2 font-technical text-xs text-muted">
                    <span className="inline-flex min-h-9 items-center gap-2 rounded-md border border-line bg-surface px-3 font-semibold text-info-strong">
                        <Clock size={14} aria-hidden="true" />
                        {status.currentTime || '--:--:--'}
                    </span>
                    <span className="inline-flex min-h-9 items-center rounded-md border border-line bg-surface px-3">
                        {status.timezone || 'playout'}
                    </span>
                </div>
            </header>

            {error || message ? (
                <div
                    role="status"
                    aria-live="polite"
                    className={[
                        'rounded-lg border px-4 py-3 text-sm font-semibold',
                        error
                            ? 'border-danger-line bg-danger-soft text-danger-strong'
                            : 'border-success-line bg-success-soft text-success-strong',
                    ].join(' ')}
                >
                    {error || message}
                </div>
            ) : null}

            <section
                className={[
                    'surface-panel p-4',
                    activeLive ? 'border-danger-line' : '',
                ].join(' ')}
            >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <p className="technical-label text-[10px] text-muted">Currently on air</p>
                        <p className="mt-1 truncate font-display text-2xl font-semibold text-ink">
                            {status.active?.title || 'Fallback'}
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                        <StatusPill
                            status={activeLive ? 'on_air' : 'ready'}
                            label={activeLive ? 'LIVE OVERRIDE' : 'PROGRAM'}
                        />
                        <button
                            className="btn-live"
                            disabled={isBusy || !activeLive}
                            type="button"
                            onClick={() => setConfirmEndOpen(true)}
                        >
                            <Square size={14} aria-hidden="true" />
                            End live
                        </button>
                    </div>
                </div>
            </section>

            <div className="grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
                <form
                    className="surface-panel grid gap-4 p-5"
                    onSubmit={(event) => void sendLive(event)}
                >
                    <div className="flex items-center gap-2">
                        <Send size={17} className="text-accent-positive" aria-hidden="true" />
                        <h2 className="font-display text-lg font-semibold text-ink">Send live</h2>
                    </div>

                    <div className="grid grid-cols-2 rounded-md border border-line bg-panel-soft p-1">
                        <button
                            className={[
                                'min-h-9 rounded px-3 text-sm font-semibold transition-colors',
                                timingMode === 'now'
                                    ? 'bg-accent-positive text-panel'
                                    : 'text-muted hover:bg-surface-high hover:text-ink',
                            ].join(' ')}
                            type="button"
                            onClick={() => setTimingMode('now')}
                        >
                            Now
                        </button>
                        <button
                            className={[
                                'min-h-9 rounded px-3 text-sm font-semibold transition-colors',
                                timingMode === 'future'
                                    ? 'bg-accent-positive text-panel'
                                    : 'text-muted hover:bg-surface-high hover:text-ink',
                            ].join(' ')}
                            type="button"
                            onClick={() => setTimingMode('future')}
                        >
                            Later
                        </button>
                    </div>

                    <label className="grid gap-1.5 text-xs font-semibold text-ink/85">
                        Live URL
                        <input
                            className="px-3 py-2 text-sm font-normal"
                            required
                            placeholder={
                                liveSourceType === 'youtube'
                                    ? 'https://www.youtube.com/watch?v=...'
                                    : 'https://.../live.m3u8'
                            }
                            value={liveUrl}
                            onChange={(event) => setLiveUrl(event.target.value)}
                        />
                    </label>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <label className="grid gap-1.5 text-xs font-semibold text-ink/85">
                            Title
                            <input
                                className="px-3 py-2 text-sm font-normal"
                                placeholder="Live"
                                value={title}
                                onChange={(event) => setTitle(event.target.value)}
                            />
                        </label>

                        <label className="grid gap-1.5 text-xs font-semibold text-ink/85">
                            Source
                            <select
                                className="px-3 py-2 text-sm font-normal"
                                value={liveSourceType}
                                onChange={(event) =>
                                    setLiveSourceType(
                                        event.target.value === 'hls' ? 'hls' : 'youtube',
                                    )
                                }
                            >
                                <option value="youtube">YouTube</option>
                                <option value="hls">HLS</option>
                            </select>
                        </label>
                    </div>

                    {timingMode === 'future' ? (
                        <div className="grid gap-3 sm:grid-cols-2">
                            <label className="grid gap-1.5 text-xs font-semibold text-ink/85">
                                Date
                                <input
                                    className="px-3 py-2 font-technical text-sm font-normal"
                                    required
                                    type="date"
                                    value={date}
                                    onChange={(event) => setDate(event.target.value)}
                                />
                            </label>
                            <label className="grid gap-1.5 text-xs font-semibold text-ink/85">
                                Time
                                <input
                                    className="px-3 py-2 font-technical text-sm font-normal"
                                    required
                                    type="time"
                                    value={startTime}
                                    onChange={(event) => setStartTime(event.target.value)}
                                />
                            </label>
                        </div>
                    ) : null}

                    {affected.length ? (
                        <div className="rounded-lg border border-warn-line bg-warn-soft p-3 text-xs text-warn-strong">
                            <p className="flex items-center gap-2 font-semibold">
                                <AlertTriangle size={15} aria-hidden="true" />
                                Overrides programming from {scheduledLabel}
                            </p>
                            <p className="mt-1 text-ink/80">
                                {affected.length} block{affected.length === 1 ? '' : 's'} affected
                            </p>
                        </div>
                    ) : null}

                    <button className="btn-primary min-h-11" disabled={isBusy} type="submit">
                        <Radio size={15} aria-hidden="true" />
                        {isBusy ? 'Sending...' : submitLabel}
                    </button>
                </form>

                <section className="surface-panel grid content-start gap-4 p-5">
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <Type size={17} className="text-accent-positive" aria-hidden="true" />
                            <h2 className="font-display text-lg font-semibold text-ink">
                                Lower third
                            </h2>
                        </div>
                        <StatusPill
                            status={lowerThirdVisible ? 'ready' : 'draft'}
                            label={lowerThirdVisible ? 'Visible' : 'Hidden'}
                        />
                    </div>

                    <label className="grid gap-1.5 text-xs font-semibold text-ink/85">
                        On-air text
                        <input
                            className="px-3 py-2 text-sm font-normal"
                            disabled={!activeLive || isBusy}
                            placeholder="Breaking headline or speaker name"
                            value={lowerThirdText}
                            onChange={(event) => setLowerThirdText(event.target.value)}
                        />
                    </label>

                    {/* Live chyron preview */}
                    <div className="rounded-lg border border-line bg-panel p-3">
                        <p className="technical-label text-[9px] text-subtle">Chyron preview</p>
                        <div
                            className={[
                                'mt-2 rounded border-l-4 px-3 py-2 text-xs font-semibold transition-opacity',
                                lowerThirdVisible
                                    ? 'border-l-danger bg-surface text-ink opacity-100'
                                    : 'border-l-line-strong bg-panel-soft text-muted opacity-65',
                            ].join(' ')}
                        >
                            {lowerThirdText.trim() || 'Lower third text appears here'}
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <button
                            className="btn-secondary"
                            disabled={!activeLive || isBusy}
                            type="button"
                            onClick={() => void updateLowerThird(true)}
                        >
                            <Type size={15} aria-hidden="true" />
                            Apply text
                        </button>
                        <button
                            className={lowerThirdVisible ? 'btn-danger' : 'btn-primary'}
                            disabled={!activeLive || isBusy}
                            type="button"
                            onClick={() => void updateLowerThird(!lowerThirdVisible)}
                        >
                            {lowerThirdVisible ? (
                                <EyeOff size={15} aria-hidden="true" />
                            ) : (
                                <Eye size={15} aria-hidden="true" />
                            )}
                            {lowerThirdVisible ? 'Hide lower third' : 'Show lower third'}
                        </button>
                    </div>

                    {!activeLive ? (
                        <p className="text-xs leading-5 text-muted">
                            Lower third controls unlock automatically while a live stream is on air.
                        </p>
                    ) : null}
                </section>
            </div>

            <ConfirmDialog
                open={confirmEndOpen}
                title="End live stream?"
                description="Ending this live override will immediately return browser playout to the scheduled rundown or fallback carousel."
                confirmLabel="End live"
                tone="danger"
                pending={isBusy}
                onCancel={() => setConfirmEndOpen(false)}
                onConfirm={() => void cancelLive()}
            />
        </main>
    );
}
