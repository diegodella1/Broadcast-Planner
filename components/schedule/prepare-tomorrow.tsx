'use client';

import {
    AlertTriangle,
    CalendarClock,
    CheckCircle2,
    ExternalLink,
    Play,
    RotateCcw,
    Sparkles,
    X,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { StatusPill } from '@/components/ui/status-pill';
import { formatTimecode } from '@/lib/helpers/time';

import type { Ranking } from '@/lib/assistant/provider';
import type { TomorrowPlan } from '@/lib/scheduling/tomorrow';

type Proposal = { id: string; plan: TomorrowPlan; ranking: Ranking };

export function PrepareTomorrow({
    initial,
    csrf,
    rehearsal,
}: {
    initial: TomorrowPlan;
    csrf: string;
    rehearsal: boolean;
}) {
    const [proposal, setProposal] = useState<Proposal | null>(null);
    const router = useRouter();
    const [message, setMessage] = useState('');
    const [isError, setIsError] = useState(false);
    const [busy, setBusy] = useState(false);
    const [preview, setPreview] = useState<string | null>(null);
    const [confirmModal, setConfirmModal] = useState<'approve' | 'reset' | null>(null);
    const plan = proposal?.plan ?? initial;

    async function action(actionType: string, iso?: string) {
        setBusy(true);
        setMessage('');
        setIsError(false);

        try {
            const response = await fetch(
                iso || actionType === 'reset' ? '/api/rehearsal' : '/api/planner/tomorrow',
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
                    body: JSON.stringify(
                        actionType === 'approve'
                            ? { action: actionType, id: proposal?.id }
                            : actionType === 'clock'
                              ? { action: actionType, iso }
                              : { action: actionType },
                    ),
                },
            );
            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error ?? 'Request failed');
            }

            if (actionType === 'propose') {
                setProposal(result);
            } else if (actionType === 'approve') {
                setMessage(
                    `Approved ${result.added} blocks. Existing commitments unchanged. Recorded in Audit.`,
                );
                setProposal(null);
                setConfirmModal(null);
                router.refresh();
            } else if (actionType === 'reset') {
                setConfirmModal(null);
                window.location.reload();
            } else {
                setProposal(null);
                setMessage(`Rehearsal clock: ${iso}. Open output to verify picture and sound.`);
                router.refresh();
            }
        } catch (error) {
            setIsError(true);
            setMessage(error instanceof Error ? error.message : 'Request failed');
        } finally {
            setBusy(false);
        }
    }

    const activeBefore = plan.before.filter((b) => b.status !== 'archived');

    return (
        <section className="surface-panel mb-5 p-5" aria-label="Prepare Tomorrow">
            <div className="flex flex-col gap-4 border-b border-line pb-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                    <p className="eyebrow text-accent-positive">
                        Prepare Tomorrow · {initial.date}
                    </p>
                    <h2 className="mt-1 font-display text-xl font-semibold tracking-tight text-ink">
                        Keep commitments. Fill only verified gaps.
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                        Live windows and ad breaks stay in place. Only an operator can approve this
                        plan.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        className="btn-primary"
                        disabled={busy}
                        onClick={() => void action('propose')}
                    >
                        <Sparkles size={14} aria-hidden="true" />
                        {busy ? 'Checking…' : 'Detect gaps and propose'}
                    </button>
                    <Link className="btn-secondary" href={`/admin/schedule/${initial.date}`}>
                        Edit tomorrow manually
                    </Link>
                    <Link className="btn-secondary" href="/admin/audit">
                        Audit
                    </Link>
                </div>
            </div>

            <div
                role="status"
                aria-live="polite"
                className={
                    message
                        ? [
                              'mt-4 rounded-lg border px-3.5 py-2.5 text-sm font-medium',
                              isError
                                  ? 'border-danger-line bg-danger-soft text-danger-strong'
                                  : 'border-success-line bg-success-soft text-success-strong',
                          ].join(' ')
                        : 'sr-only'
                }
            >
                {message}
            </div>

            {plan.conflicts.length > 0 ? (
                <div className="mt-4 grid gap-2">
                    {plan.conflicts.map((conflict) => (
                        <div
                            key={conflict}
                            className="flex items-start gap-2 rounded-lg border border-danger-line bg-danger-soft px-3.5 py-2.5 text-sm text-danger-strong"
                        >
                            <AlertTriangle
                                size={15}
                                className="mt-0.5 shrink-0"
                                aria-hidden="true"
                            />
                            <span>{conflict}</span>
                        </div>
                    ))}
                </div>
            ) : null}

            <div className="mt-5 grid gap-5 lg:grid-cols-2">
                <div className="rounded-lg border border-line bg-panel-soft p-4">
                    <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-sm font-semibold text-ink">
                            Before · commitments unchanged
                        </h3>
                        <span className="font-technical text-[11px] text-muted">
                            {activeBefore.length} blocks
                        </span>
                    </div>

                    {activeBefore.length > 0 ? (
                        <ul className="mt-3 grid gap-2">
                            {activeBefore.map((b) => (
                                <li
                                    key={b.id}
                                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface px-3 py-2 text-xs"
                                >
                                    <div className="min-w-0 flex-1">
                                        <span className="font-technical text-[11px] text-info-strong">
                                            {formatTimecode(b.startTimeSeconds)} –{' '}
                                            {formatTimecode(b.startTimeSeconds + b.durationSeconds)}
                                        </span>
                                        <span className="mx-1.5 text-subtle">·</span>
                                        <span className="font-semibold text-ink">{b.title}</span>
                                        {b.blockType === 'ad' ? (
                                            <strong className="ml-2 rounded border border-warn-line bg-warn-soft px-1.5 py-0.5 font-technical text-[10px] text-warn-strong">
                                                FIXED AD
                                            </strong>
                                        ) : null}
                                    </div>
                                    <Link
                                        href={`/output/preview/${b.id}`}
                                        target="_blank"
                                        className="inline-flex items-center gap-1 font-semibold text-accent-positive hover:underline"
                                    >
                                        Preview
                                        <ExternalLink size={11} aria-hidden="true" />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="mt-3 text-xs text-muted">No blocks scheduled yet.</p>
                    )}

                    <div className="mt-4 border-t border-line pt-3">
                        <div className="flex items-center justify-between gap-2">
                            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-muted">
                                Gaps ({plan.gaps.length})
                            </h3>
                            <StatusPill
                                status={plan.gaps.length > 0 ? 'warn' : 'ready'}
                                label={plan.gaps.length > 0 ? `${plan.gaps.length} open` : 'Full'}
                            />
                        </div>
                        {plan.gaps.length > 0 ? (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                                {plan.gaps.map((g) => (
                                    <p
                                        key={g.start}
                                        className="rounded border border-warn-line/60 bg-warn-soft/50 px-2 py-1 font-technical text-[11px] text-warn-strong"
                                    >
                                        {formatTimecode(g.start)} – {formatTimecode(g.end)}
                                    </p>
                                ))}
                            </div>
                        ) : null}
                    </div>
                </div>

                <div className="rounded-lg border border-line bg-panel-soft p-4">
                    <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-sm font-semibold text-ink">
                            After · proposed additions only
                        </h3>
                        {proposal ? (
                            <StatusPill
                                status="ready"
                                label={`${plan.additions.length} proposed`}
                            />
                        ) : null}
                    </div>

                    {!proposal ? (
                        <p className="mt-3 text-sm text-muted">
                            Run the check to create a reviewable proposal.
                        </p>
                    ) : (
                        <div className="mt-3 space-y-3">
                            <p className="rounded-md border border-info-line/50 bg-info-soft/40 px-3 py-2 text-xs leading-5 text-info-strong">
                                {proposal.ranking.explanation}
                            </p>
                            {plan.additions.length > 0 ? (
                                <ul className="grid gap-2">
                                    {plan.additions.map((a) => (
                                        <li
                                            key={a.startTimeSeconds}
                                            className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface px-3 py-2 text-xs"
                                        >
                                            <div className="min-w-0 flex-1">
                                                <span className="font-technical text-[11px] text-accent-positive">
                                                    {formatTimecode(a.startTimeSeconds)} –{' '}
                                                    {formatTimecode(
                                                        a.startTimeSeconds + a.durationSeconds,
                                                    )}
                                                </span>
                                                <span className="mx-1.5 text-subtle">·</span>
                                                <span className="font-semibold text-ink">
                                                    {a.title}
                                                </span>
                                            </div>
                                            <button
                                                type="button"
                                                className="inline-flex items-center gap-1 font-semibold text-accent-positive hover:underline"
                                                onClick={() => setPreview(a.previewUrl)}
                                            >
                                                <Play size={11} aria-hidden="true" />
                                                Preview candidate
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            ) : null}
                            {plan.pending.map((g) => (
                                <p
                                    key={g.start}
                                    className="rounded-md border border-warn-line bg-warn-soft px-3 py-2 text-xs text-warn-strong"
                                >
                                    Pending {formatTimecode(g.start)} – {formatTimecode(g.end)}:{' '}
                                    {g.reason}
                                </p>
                            ))}
                            <button
                                type="button"
                                className="btn-primary mt-2"
                                disabled={busy || !plan.additions.length || !!plan.conflicts.length}
                                onClick={() => setConfirmModal('approve')}
                            >
                                <CheckCircle2 size={14} aria-hidden="true" />
                                Approve additions atomically
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {preview ? (
                <div className="mt-5 rounded-lg border border-line bg-panel p-4">
                    <div className="mb-3 flex items-center justify-between">
                        <p className="technical-label text-[10px] text-muted">Candidate preview</p>
                        <button
                            type="button"
                            className="btn-secondary min-h-8 px-2.5 text-xs"
                            onClick={() => setPreview(null)}
                        >
                            <X size={13} aria-hidden="true" />
                            Close preview
                        </button>
                    </div>
                    <video src={preview} controls className="max-h-96 w-full rounded-md bg-black">
                        <track kind="captions" />
                    </video>
                </div>
            ) : null}

            {rehearsal ? (
                <div className="mt-5 rounded-lg border border-info-line/50 bg-panel-soft p-4">
                    <div className="flex items-center gap-2">
                        <CalendarClock
                            size={16}
                            className="text-accent-positive"
                            aria-hidden="true"
                        />
                        <h3 className="font-display text-sm font-semibold text-ink">
                            Private rehearsal · isolated clock and data
                        </h3>
                    </div>
                    <p className="mt-1.5 text-xs leading-5 text-muted">
                        The output uses the same playout engine. Check the block title, picture and
                        audio—not just the HTTP status.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                        <button
                            type="button"
                            className="btn-secondary text-xs"
                            disabled={busy}
                            onClick={() => void action('clock', '2026-12-11T07:55:00.000Z')}
                        >
                            Dec 10 · 23:55 LA
                        </button>
                        <button
                            type="button"
                            className="btn-secondary text-xs"
                            disabled={busy}
                            onClick={() => void action('clock', '2026-12-11T08:05:00.000Z')}
                        >
                            Dec 11 · 00:05 LA
                        </button>
                        <button
                            type="button"
                            className="btn-secondary text-xs"
                            disabled={busy}
                            onClick={() => void action('clock', '2026-12-11T07:59:55.000Z')}
                        >
                            Cross midnight in 5 seconds
                        </button>
                        <a
                            className="btn-primary text-xs"
                            href="/api/output/session?return_to=/output/live"
                            target="_blank"
                            rel="noreferrer"
                        >
                            Open rehearsal output
                        </a>
                        <button
                            type="button"
                            className="btn-danger text-xs"
                            disabled={busy}
                            onClick={() => setConfirmModal('reset')}
                        >
                            <RotateCcw size={13} aria-hidden="true" />
                            Reset rehearsal
                        </button>
                    </div>
                </div>
            ) : null}

            <ConfirmDialog
                open={confirmModal === 'approve'}
                title="Approve proposed additions?"
                description="Approve all proposed additions? Existing blocks and fixed commitments stay unchanged."
                confirmLabel="Approve additions"
                tone="primary"
                pending={busy}
                onCancel={() => setConfirmModal(null)}
                onConfirm={() => void action('approve')}
            />
            <ConfirmDialog
                open={confirmModal === 'reset'}
                title="Reset private rehearsal?"
                description="Reset only this private rehearsal clock and isolated schedule data?"
                confirmLabel="Reset rehearsal"
                tone="danger"
                pending={busy}
                onCancel={() => setConfirmModal(null)}
                onConfirm={() => void action('reset')}
            />
        </section>
    );
}
