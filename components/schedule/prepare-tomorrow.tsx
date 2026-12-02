'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { formatTimecode } from '@/lib/helpers/time';
import type { TomorrowPlan } from '@/lib/scheduling/tomorrow';
import type { Ranking } from '@/lib/assistant/provider';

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
    const [busy, setBusy] = useState(false);
    const [preview, setPreview] = useState<string | null>(null);
    const plan = proposal?.plan ?? initial;
    async function action(action: string, iso?: string) {
        setBusy(true);
        setMessage('');

        try {
            const response = await fetch(
                iso || action === 'reset' ? '/api/rehearsal' : '/api/planner/tomorrow',
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
                    body: JSON.stringify(
                        action === 'approve'
                            ? { action, id: proposal?.id }
                            : action === 'clock'
                              ? { action, iso }
                              : { action },
                    ),
                },
            );
            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error ?? 'Request failed');
            }

            if (action === 'propose') {
                setProposal(result);
            } else if (action === 'approve') {
                setMessage(
                    `Approved ${result.added} blocks. Existing commitments unchanged. Recorded in Audit.`,
                );
                setProposal(null);
                router.refresh();
            } else if (action === 'reset') {
                window.location.reload();
            } else {
                setProposal(null);
                setMessage(`Rehearsal clock: ${iso}. Open output to verify picture and sound.`);
                router.refresh();
            }
        } catch (error) {
            setMessage(error instanceof Error ? error.message : 'Request failed');
        } finally {
            setBusy(false);
        }
    }

    return (
        <section
            className="mt-6 space-y-5 border border-line bg-surface p-6"
            aria-label="Prepare Tomorrow"
        >
            <div>
                <p className="technical-label">Prepare Tomorrow · {initial.date}</p>
                <h2 className="text-2xl font-semibold">
                    Keep commitments. Fill only verified gaps.
                </h2>
                <p>
                    Live windows and ad breaks stay in place. Only an operator can approve this
                    plan.
                </p>
            </div>
            <div className="flex flex-wrap gap-3">
                <button className="btn-primary" disabled={busy} onClick={() => action('propose')}>
                    {busy ? 'Checking…' : 'Detect gaps and propose'}
                </button>
                <Link className="btn-secondary" href={`/admin/schedule/${initial.date}`}>
                    Edit tomorrow manually
                </Link>
                <Link className="btn-secondary" href="/admin/audit">
                    Audit
                </Link>
            </div>
            <p role="status" className="text-accent-positive">
                {message}
            </p>
            {plan.conflicts.map((c) => (
                <p key={c} className="text-red-400">
                    {c}
                </p>
            ))}
            <div className="grid gap-6 lg:grid-cols-2">
                <div>
                    <h3 className="font-semibold">Before · commitments unchanged</h3>
                    <ul className="space-y-2">
                        {plan.before
                            .filter((b) => b.status !== 'archived')
                            .map((b) => (
                                <li key={b.id}>
                                    {formatTimecode(b.startTimeSeconds)} –{' '}
                                    {formatTimecode(b.startTimeSeconds + b.durationSeconds)} ·{' '}
                                    {b.title}{' '}
                                    <strong>{b.blockType === 'ad' ? 'FIXED AD' : ''}</strong>{' '}
                                    <Link href={`/output/preview/${b.id}`} target="_blank">
                                        Preview
                                    </Link>
                                </li>
                            ))}
                    </ul>
                    <h3 className="mt-4 font-semibold">Gaps ({plan.gaps.length})</h3>
                    {plan.gaps.map((g) => (
                        <p key={g.start}>
                            {formatTimecode(g.start)} – {formatTimecode(g.end)}
                        </p>
                    ))}
                </div>
                <div>
                    <h3 className="font-semibold">After · proposed additions only</h3>
                    {!proposal && <p>Run the check to create a reviewable proposal.</p>}
                    {proposal && (
                        <>
                            <p>{proposal.ranking.explanation}</p>
                            <ul>
                                {plan.additions.map((a) => (
                                    <li key={a.startTimeSeconds} className="my-2">
                                        {formatTimecode(a.startTimeSeconds)} –{' '}
                                        {formatTimecode(a.startTimeSeconds + a.durationSeconds)} ·{' '}
                                        {a.title}{' '}
                                        <button
                                            className="underline"
                                            onClick={() => setPreview(a.previewUrl)}
                                        >
                                            Preview candidate
                                        </button>
                                    </li>
                                ))}
                            </ul>
                            {plan.pending.map((g) => (
                                <p key={g.start} className="my-2 text-amber-400">
                                    Pending {formatTimecode(g.start)} – {formatTimecode(g.end)}:{' '}
                                    {g.reason}
                                </p>
                            ))}
                            <button
                                className="btn-primary mt-4"
                                disabled={busy || !plan.additions.length || !!plan.conflicts.length}
                                onClick={() => {
                                    if (
                                        window.confirm(
                                            'Approve all proposed additions? Existing blocks stay unchanged.',
                                        )
                                    ) {
                                        void action('approve');
                                    }
                                }}
                            >
                                Approve additions atomically
                            </button>
                        </>
                    )}
                </div>
            </div>
            {preview && (
                <div>
                    <video src={preview} controls className="max-h-96 w-full">
                        <track kind="captions" />
                    </video>
                    <button onClick={() => setPreview(null)}>Close preview</button>
                </div>
            )}
            {rehearsal && (
                <div className="space-y-3 border-t border-line pt-5">
                    <h3 className="font-semibold">Private rehearsal · isolated clock and data</h3>
                    <p>
                        The output uses the same playout engine. Check the block title, picture and
                        audio—not just the HTTP status.
                    </p>
                    <div className="flex flex-wrap gap-3">
                        <button
                            className="btn-secondary"
                            disabled={busy}
                            onClick={() => action('clock', '2026-12-11T07:55:00.000Z')}
                        >
                            Dec 10 · 23:55 LA
                        </button>
                        <button
                            className="btn-secondary"
                            disabled={busy}
                            onClick={() => action('clock', '2026-12-11T08:05:00.000Z')}
                        >
                            Dec 11 · 00:05 LA
                        </button>
                        <button
                            className="btn-secondary"
                            disabled={busy}
                            onClick={() => action('clock', '2026-12-11T07:59:55.000Z')}
                        >
                            Cross midnight in 5 seconds
                        </button>
                        <a
                            className="btn-primary"
                            href="/api/output/session?return_to=/output/live"
                            target="_blank"
                            rel="noreferrer"
                        >
                            Open rehearsal output
                        </a>
                        <button
                            className="btn-secondary"
                            disabled={busy}
                            onClick={() => {
                                if (window.confirm('Reset only this private rehearsal?')) {
                                    void action('reset');
                                }
                            }}
                        >
                            Reset rehearsal
                        </button>
                    </div>
                </div>
            )}
        </section>
    );
}
