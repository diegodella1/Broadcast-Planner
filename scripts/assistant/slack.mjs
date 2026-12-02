export function slackAdapter(env, fetcher = fetch) {
    if (env.SLACK_ENABLED !== 'true') return null;
    const chat = env.SLACK_ALLOWED_CHAT;
    const users = (env.SLACK_ALLOWED_USERS ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    if (!env.SLACK_BOT_TOKEN || !env.SLACK_TEAM_ID || !chat || !users.length)
        throw new Error('Slack configuration incomplete');
    let oldest = String(Date.now() / 1000);
    let cursor = '';
    let newest = oldest;
    async function call(method, body = {}) {
        const read = ['auth.test', 'conversations.info', 'conversations.history'].includes(method);
        const query = new URLSearchParams(Object.entries(body).map(([k, v]) => [k, String(v)]));
        const response = await fetcher(
            `https://slack.com/api/${method}${read ? `?${query}` : ''}`,
            {
                method: read ? 'GET' : 'POST',
                redirect: 'error',
                signal: AbortSignal.timeout(10000),
                headers: {
                    Authorization: `Bearer ${env.SLACK_BOT_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                ...(read ? {} : { body: JSON.stringify(body) }),
            },
        );
        const data = await response.json();
        if (!response.ok || !data.ok) throw new Error('Slack unavailable');
        return data;
    }
    return {
        channel: 'slack',
        chat,
        async verify() {
            const auth = await call('auth.test');
            if (auth.team_id !== env.SLACK_TEAM_ID) throw new Error('Unauthorized workspace');
            const { channel } = await call('conversations.info', { channel: chat });
            if (
                channel.id !== chat ||
                !channel.is_private ||
                channel.is_ext_shared ||
                channel.is_org_shared
            )
                throw new Error('Private unshared Slack channel required');
        },
        async poll() {
            const data = await call('conversations.history', {
                channel: chat,
                oldest,
                limit: 15,
                ...(cursor ? { cursor } : {}),
            });
            const messages = data.messages ?? [];
            for (const message of messages)
                if (Number(message.ts) > Number(newest)) newest = message.ts;
            cursor = data.response_metadata?.next_cursor ?? '';
            if (!cursor) oldest = newest;
            return messages
                .filter(
                    (m) =>
                        users.includes(m.user) &&
                        !m.bot_id &&
                        !m.subtype &&
                        typeof m.text === 'string' &&
                        m.text.length <= 1000,
                )
                .reverse()
                .map((m) => ({ eventId: m.ts, user: m.user, text: m.text }));
        },
        async send(text) {
            await call('chat.postMessage', {
                channel: chat,
                text: text.slice(0, 3900),
                mrkdwn: false,
                unfurl_links: false,
                unfurl_media: false,
            });
        },
    };
}
