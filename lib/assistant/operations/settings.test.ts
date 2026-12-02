import { afterEach, expect, it, vi } from 'vitest';
import { allChannelSettings, runtimeSettings, saveChannelSettings } from './settings';
import { decryptSecret } from '../../auth/crypto';
const db = vi.hoisted(() => ({
    rows: new Map<
        string,
        { public_config: string; encrypted_secret: string | null; status: string }
    >(),
    audit: [] as unknown[][],
}));
vi.mock('../../db/client', () => ({
    getAtomicDb: async () => ({
        prepare: (sql: string) => ({
            bind: (...values: unknown[]) => ({
                sql,
                values,
                first: async () => db.rows.get(String(values[0])) ?? null,
            }),
        }),
        batch: async (statements: { sql: string; values: unknown[] }[]) => {
            const save = statements.find((s) =>
                s.sql.startsWith('INSERT INTO integration_settings'),
            )!;
            db.rows.set(String(save.values[0]), {
                public_config: String(save.values[1]),
                encrypted_secret: save.values[2] as string | null,
                status: String(save.values[3]),
            });
            db.audit.push(
                statements.find((s) => s.sql.startsWith('INSERT INTO audit_log'))!.values,
            );
        },
    }),
}));
afterEach(() => {
    db.rows.clear();
    db.audit.length = 0;
    vi.unstubAllEnvs();
});
const input = {
    channel: 'telegram',
    revision: null,
    chat: '123',
    users: ['456'],
    team: '',
    enabled: false,
    authorized: false,
    token: 'private-test-token',
};
it('stores encrypted credentials, exposes only presence, and stays disabled without explicit authorization', async () => {
    vi.stubEnv('APP_ENCRYPTION_KEY', 'a'.repeat(32));
    const config = await saveChannelSettings(input, 'admin:admin');
    const secret = db.rows.get('operations_telegram')!.encrypted_secret!;
    expect(secret).not.toContain(input.token);
    expect(decryptSecret(secret)).toBe(input.token);
    expect(JSON.stringify(await allChannelSettings())).not.toContain(input.token);
    expect(JSON.stringify(await runtimeSettings())).not.toContain(input.token);
    expect(JSON.stringify(db.audit)).not.toContain(input.token);
    expect(config.enabled).toBe(false);
    await expect(
        saveChannelSettings({ ...input, revision: config.revision, enabled: true }, 'admin:admin'),
    ).rejects.toThrow(/authorized/);
});
it('supports authorized enablement, keeping/rotating/removing credentials and stale-edit rejection', async () => {
    vi.stubEnv('APP_ENCRYPTION_KEY', 'a'.repeat(32));
    const saved = await saveChannelSettings(input, 'admin:admin');
    const enabled = await saveChannelSettings(
        { ...input, revision: saved.revision, token: '', enabled: true, authorized: true },
        'admin:admin',
    );
    expect((await runtimeSettings())[0]).toMatchObject({ token: input.token, enabled: true });
    await expect(
        saveChannelSettings({ ...input, revision: saved.revision }, 'admin:admin'),
    ).rejects.toThrow(/changed/);
    const rotated = await saveChannelSettings(
        {
            ...input,
            revision: enabled.revision,
            token: 'rotated-token',
            enabled: true,
            authorized: true,
        },
        'admin:admin',
    );
    expect((await runtimeSettings())[0]).toMatchObject({ token: 'rotated-token' });
    const removed = await saveChannelSettings(
        { ...input, revision: rotated.revision, token: '', removeToken: true },
        'admin:admin',
    );
    expect(removed).toMatchObject({ configured: false, enabled: false });
    expect((await runtimeSettings())[0]).not.toHaveProperty('token');
});
it('requires a workspace for Slack and never inherits environment enablement', async () => {
    vi.stubEnv('TELEGRAM_ENABLED', 'true');
    expect((await allChannelSettings())[0]?.enabled).toBe(false);
    vi.stubEnv('APP_ENCRYPTION_KEY', 'a'.repeat(32));
    await expect(
        saveChannelSettings(
            {
                ...input,
                channel: 'slack',
                chat: 'C123',
                users: ['U123'],
                enabled: true,
                authorized: true,
            },
            'admin:admin',
        ),
    ).rejects.toThrow(/required fields/);
});
