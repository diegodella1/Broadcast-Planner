'use client';

import { Bot, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';

import { StatusPill } from '@/components/ui/status-pill';

import type { ChannelSettings } from '@/lib/assistant/operations/settings';

export function AssistantSettings({ csrf }: { csrf: string }) {
    const [channels, setChannels] = useState<ChannelSettings[]>([]);
    const [message, setMessage] = useState('');

    async function load() {
        const response = await fetch('/api/assistant/settings', { cache: 'no-store' });

        if (!response.ok) {
            throw new Error('Assistant configuration requires an admin account.');
        }
        setChannels(await response.json());
    }

    useEffect(() => {
        const controller = new AbortController();
        void fetch('/api/assistant/settings', { cache: 'no-store', signal: controller.signal })
            .then(async (response) => {
                if (!response.ok) {
                    throw new Error('Assistant configuration requires an admin account.');
                }

                return response.json();
            })
            .then(setChannels)
            .catch((error) => {
                if (!controller.signal.aborted) {
                    setMessage(error.message);
                }
            });

        return () => controller.abort();
    }, []);

    return (
        <section className="surface-panel mt-5 p-5" aria-label="Operations assistant settings">
            <div className="border-b border-line pb-4">
                <p className="eyebrow text-accent-positive">Integrations</p>
                <h2 className="mt-1 flex items-center gap-2 font-display text-xl font-semibold tracking-tight text-ink">
                    <Bot size={18} className="text-accent-positive" aria-hidden="true" />
                    Operations assistant
                </h2>
                <p className="mt-1.5 max-w-3xl text-sm text-muted">
                    Configure Telegram and Slack independently. Tokens are encrypted on the server
                    and never returned to this panel. Saving a disabled channel sends no messages.
                </p>
            </div>

            <div
                role="status"
                aria-live="polite"
                className={
                    message
                        ? 'mt-4 rounded-lg border border-info-line bg-info-soft px-3.5 py-2.5 text-sm font-medium text-info-strong'
                        : 'sr-only'
                }
            >
                {message}
            </div>

            <div className="mt-5 grid gap-5 lg:grid-cols-2">
                {channels.map((channel) => (
                    <ChannelForm
                        key={`${channel.channel}:${channel.revision}`}
                        config={channel}
                        save={async (form) => {
                            const response = await fetch('/api/assistant/settings', {
                                method: 'POST',
                                headers: {
                                    'Content-Type': 'application/json',
                                    'x-csrf-token': csrf,
                                },
                                body: JSON.stringify(form),
                            });
                            const result = await response.json();

                            if (!response.ok) {
                                throw new Error(result.error);
                            }
                            setMessage(
                                `${channel.channel} configuration saved. ${form.enabled ? 'The worker will pick up the authorized configuration.' : 'Channel is disabled.'}`,
                            );
                            await load();
                        }}
                        report={setMessage}
                    />
                ))}
            </div>
        </section>
    );
}

function ChannelForm({
    config,
    save,
    report,
}: {
    config: ChannelSettings;
    save: (form: Record<string, unknown>) => Promise<void>;
    report: (message: string) => void;
}) {
    const [busy, setBusy] = useState(false);

    return (
        <form
            className="grid gap-3.5 rounded-lg border border-line bg-panel-soft p-5"
            onSubmit={async (event) => {
                event.preventDefault();
                const form = event.currentTarget;
                const data = new FormData(form);
                setBusy(true);

                try {
                    await save({
                        channel: config.channel,
                        revision: config.revision,
                        chat: String(data.get('chat') ?? '').trim(),
                        users: String(data.get('users') ?? '')
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        team: String(data.get('team') ?? '').trim(),
                        token: String(data.get('token') ?? ''),
                        enabled: data.has('enabled'),
                        authorized: data.has('authorized'),
                        removeToken: data.has('removeToken'),
                    });
                    form.reset();
                } catch (error) {
                    report(error instanceof Error ? error.message : 'Configuration failed');
                } finally {
                    setBusy(false);
                }
            }}
        >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                <h3 className="font-display text-base font-semibold capitalize text-ink">
                    {config.channel} · {config.enabled ? 'Enabled' : 'Disabled'}
                </h3>
                <div className="flex items-center gap-2">
                    <StatusPill
                        status={config.enabled ? 'ready' : 'draft'}
                        label={config.enabled ? 'Enabled' : 'Disabled'}
                    />
                </div>
            </div>

            <label className="grid gap-1.5 text-xs font-semibold text-ink/85">
                Bot token
                <input
                    name="token"
                    type="password"
                    autoComplete="new-password"
                    placeholder={
                        config.configured
                            ? 'Stored securely — leave blank to keep'
                            : 'Enter bot token'
                    }
                    className="w-full px-3 py-2 text-sm font-normal"
                />
            </label>
            <p className="flex items-center gap-1.5 font-technical text-[11px] text-muted">
                <ShieldCheck
                    size={13}
                    className={config.configured ? 'text-success-strong' : 'text-subtle'}
                    aria-hidden="true"
                />
                Credential: {config.configured ? 'configured' : 'not configured'}
            </p>

            <label className="grid gap-1.5 text-xs font-semibold text-ink/85">
                Private {config.channel === 'slack' ? 'channel' : 'chat'} ID
                <input
                    name="chat"
                    defaultValue={config.chat}
                    className="w-full px-3 py-2 font-technical text-sm font-normal"
                />
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-ink/85">
                Authorized user IDs (comma-separated)
                <input
                    name="users"
                    defaultValue={config.users.join(',')}
                    className="w-full px-3 py-2 font-technical text-sm font-normal"
                />
            </label>

            {config.channel === 'slack' ? (
                <label className="grid gap-1.5 text-xs font-semibold text-ink/85">
                    Workspace ID
                    <input
                        name="team"
                        defaultValue={config.team}
                        className="w-full px-3 py-2 font-technical text-sm font-normal"
                    />
                </label>
            ) : null}

            <div className="grid gap-2 pt-1">
                <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-line bg-surface px-3 py-2.5 text-xs font-medium text-ink">
                    <input
                        name="enabled"
                        type="checkbox"
                        defaultChecked={config.enabled}
                        className="mt-0.5 h-4 w-4 shrink-0"
                    />
                    <span>Enable this channel</span>
                </label>
                <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-line bg-surface px-3 py-2.5 text-xs font-medium text-ink">
                    <input name="authorized" type="checkbox" className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                        I authorize this private destination and the listed users to receive
                        operational messages.
                    </span>
                </label>
                <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-line bg-surface px-3 py-2.5 text-xs font-medium text-muted">
                    <input name="removeToken" type="checkbox" className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>Remove stored token (disable the channel first)</span>
                </label>
            </div>

            <button type="submit" className="btn-primary mt-1" disabled={busy}>
                {busy ? 'Saving…' : 'Save configuration'}
            </button>
        </form>
    );
}
