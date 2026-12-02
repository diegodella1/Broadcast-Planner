'use client';
import { useEffect, useState } from 'react';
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
            <h2 className="text-xl font-semibold">Operations assistant</h2>
            <p className="mt-2 text-sm text-muted">
                Configure Telegram and Slack independently. Tokens are encrypted on the server and
                never returned to this panel. Saving a disabled channel sends no messages.
            </p>
            <p role="status" className="my-3">
                {message}
            </p>
            <div className="grid gap-5 lg:grid-cols-2">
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
            className="grid gap-3 rounded border border-line p-4"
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
            <h3 className="font-semibold capitalize">
                {config.channel} · {config.enabled ? 'Enabled' : 'Disabled'}
            </h3>
            <label>
                Bot token{' '}
                <input
                    name="token"
                    type="password"
                    autoComplete="new-password"
                    placeholder={
                        config.configured
                            ? 'Stored securely — leave blank to keep'
                            : 'Enter bot token'
                    }
                    className="mt-1 w-full border border-line px-3 py-2"
                />
            </label>
            <p className="text-xs text-muted">
                Credential: {config.configured ? 'configured' : 'not configured'}
            </p>
            <label>
                Private {config.channel === 'slack' ? 'channel' : 'chat'} ID{' '}
                <input
                    name="chat"
                    defaultValue={config.chat}
                    className="mt-1 w-full border border-line px-3 py-2"
                />
            </label>
            <label>
                Authorized user IDs (comma-separated){' '}
                <input
                    name="users"
                    defaultValue={config.users.join(',')}
                    className="mt-1 w-full border border-line px-3 py-2"
                />
            </label>
            {config.channel === 'slack' && (
                <label>
                    Workspace ID{' '}
                    <input
                        name="team"
                        defaultValue={config.team}
                        className="mt-1 w-full border border-line px-3 py-2"
                    />
                </label>
            )}
            <label>
                <input name="enabled" type="checkbox" defaultChecked={config.enabled} /> Enable this
                channel
            </label>
            <label>
                <input name="authorized" type="checkbox" /> I authorize this private destination and
                the listed users to receive operational messages.
            </label>
            <label>
                <input name="removeToken" type="checkbox" /> Remove stored token (disable the
                channel first)
            </label>
            <button className="btn-primary" disabled={busy}>
                {busy ? 'Saving…' : 'Save configuration'}
            </button>
        </form>
    );
}
