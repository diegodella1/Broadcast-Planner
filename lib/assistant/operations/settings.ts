import { randomUUID } from 'node:crypto';
import { getAtomicDb } from '../../db/client';
import { encryptSecret, decryptSecret } from '../../auth/crypto';
import { assistantSettingsSchema } from '../../schemas/assistant-settings';
import type { z } from 'zod';
export type Channel = 'telegram' | 'slack';
export type ChannelSettings = {
    channel: Channel;
    revision: string | null;
    enabled: boolean;
    chat: string;
    users: string[];
    team: string;
    configured: boolean;
};
type Row = { public_config: string; encrypted_secret: string | null; status: string };
async function row(channel: Channel) {
    return (await getAtomicDb())
        .prepare(
            'SELECT public_config,encrypted_secret,status FROM integration_settings WHERE provider=?',
        )
        .bind(`operations_${channel}`)
        .first<Row>();
}
function publicSettings(channel: Channel, value: Row | null): ChannelSettings {
    const config = value ? JSON.parse(value.public_config) : {};

    return {
        channel,
        revision: config.revision ?? null,
        enabled: value?.status === 'enabled',
        chat: config.chat ?? '',
        users: config.users ?? [],
        team: config.team ?? '',
        configured: Boolean(value?.encrypted_secret),
    };
}
export async function channelConfig(channel: Channel) {
    return publicSettings(channel, await row(channel));
}
export async function allChannelSettings() {
    return Promise.all((['telegram', 'slack'] as const).map(channelConfig));
}
export function validateChannelInput(
    input: z.infer<typeof assistantSettingsSchema>,
    configured: boolean,
) {
    const idPattern = input.channel === 'telegram' ? /^\d+$/ : /^[A-Z][A-Z0-9]+$/;

    if (
        (input.chat && !idPattern.test(input.chat)) ||
        input.users.some((user) => !idPattern.test(user))
    ) {
        throw new Error('Invalid chat or user ID');
    }

    if (input.channel === 'slack' && input.team && !/^T[A-Z0-9]+$/.test(input.team)) {
        throw new Error('Invalid workspace ID');
    }

    if (
        input.enabled &&
        (!input.authorized ||
            !configured ||
            !input.chat ||
            !input.users.length ||
            (input.channel === 'slack' && !input.team))
    ) {
        throw new Error(
            'Confirm an authorized private destination and complete all required fields before enabling',
        );
    }
}
export async function saveChannelSettings(raw: unknown, actor: string) {
    const input = assistantSettingsSchema.parse(raw);
    const previous = await row(input.channel);
    const current = publicSettings(input.channel, previous);

    if (current.revision !== input.revision) {
        throw new Error('Configuration changed. Reload before saving.');
    }
    const secret = input.removeToken
        ? null
        : input.token
          ? encryptSecret(input.token)
          : (previous?.encrypted_secret ?? null);
    validateChannelInput(input, Boolean(secret));
    const revision = randomUUID();
    const config = JSON.stringify({
        revision,
        chat: input.chat,
        users: [...new Set(input.users)],
        team: input.team,
    });
    const now = new Date().toISOString();
    const guard = randomUUID();
    const db = await getAtomicDb();
    await db.batch([
        db
            .prepare(
                "INSERT INTO planner_assertion(id,valid) VALUES(?,CASE WHEN (SELECT json_extract(public_config,'$.revision') FROM integration_settings WHERE provider=?) IS ? THEN 1 ELSE 0 END)",
            )
            .bind(guard, `operations_${input.channel}`, input.revision),
        db
            .prepare(
                'INSERT INTO integration_settings(provider,public_config,encrypted_secret,status,created_at,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(provider) DO UPDATE SET public_config=excluded.public_config,encrypted_secret=excluded.encrypted_secret,status=excluded.status,updated_at=excluded.updated_at',
            )
            .bind(
                `operations_${input.channel}`,
                config,
                secret,
                input.enabled ? 'enabled' : 'disabled',
                now,
                now,
            ),
        db
            .prepare(
                'INSERT INTO audit_log(id,actor,action,entity_type,entity_id,metadata,created_at) VALUES(?,?,?,?,?,?,?)',
            )
            .bind(
                guard,
                actor,
                'assistant.configuration_updated',
                'integration_settings',
                `operations_${input.channel}`,
                JSON.stringify({
                    result: 'success',
                    enabled: input.enabled,
                    credentialChanged: Boolean(input.token || input.removeToken),
                    revision,
                }),
                now,
            ),
        db.prepare('DELETE FROM planner_assertion WHERE id=?').bind(guard),
    ]);

    return channelConfig(input.channel);
}
export async function runtimeSettings() {
    return Promise.all(
        (['telegram', 'slack'] as const).map(async (channel) => {
            const stored = await row(channel);
            const config = publicSettings(channel, stored);

            if (!config.enabled || !stored?.encrypted_secret) {
                return { ...config, enabled: false };
            }

            return { ...config, token: decryptSecret(stored.encrypted_secret) };
        }),
    );
}
