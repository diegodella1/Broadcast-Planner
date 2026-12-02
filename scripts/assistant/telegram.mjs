export function telegramAdapter(env, fetcher = fetch) {
    const chat = env.TELEGRAM_ALLOWED_CHAT;
    const users = (env.TELEGRAM_ALLOWED_USERS ?? '').split(',').map((s) => s.trim());
    if (env.TELEGRAM_ENABLED !== 'true') return null;
    if (!env.TELEGRAM_BOT_TOKEN || !chat || !users.filter(Boolean).length)
        throw new Error('Telegram configuration incomplete');
    let offset = 0;
    async function call(method, body) {
        const response = await fetcher(
            `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`,
            {
                method: 'POST',
                redirect: 'error',
                signal: AbortSignal.timeout(10000),
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            },
        );
        const data = await response.json();
        if (!response.ok || !data.ok) throw new Error('Telegram unavailable');
        return data.result;
    }
    return {
        channel: 'telegram',
        chat,
        async verify() {
            const result = await call('getChat', { chat_id: chat });
            if (result.type !== 'private' || String(result.id) !== chat)
                throw new Error('Private Telegram chat required');
        },
        async poll() {
            const updates = await call('getUpdates', {
                offset,
                timeout: 0,
                allowed_updates: ['message'],
                limit: 50,
            });
            const result = [];
            for (const update of updates) {
                offset = Math.max(offset, update.update_id + 1);
                const m = update.message;
                if (
                    m?.chat?.type !== 'private' ||
                    String(m.chat.id) !== chat ||
                    !users.includes(String(m.from?.id)) ||
                    m.from?.is_bot ||
                    typeof m.text !== 'string' ||
                    m.text.length > 1000
                )
                    continue;
                result.push({
                    eventId: String(update.update_id),
                    user: String(m.from.id),
                    text: m.text,
                });
            }
            return result;
        },
        async send(text) {
            await call('sendMessage', {
                chat_id: chat,
                text: text.slice(0, 4000),
                link_preview_options: { is_disabled: true },
            });
        },
    };
}
