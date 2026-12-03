import { randomUUID, timingSafeEqual } from 'node:crypto';
import { getAtomicDb } from '../db/client';
import { encryptSecret, decryptSecret } from '../auth/crypto';

type DirectRow = {
    desired: string;
    version: number;
    encrypted_destination: string | null;
    destination_host: string | null;
    state: string;
    error_code: string | null;
    heartbeat_at: string | null;
};
export function directEnabled() {
    return process.env.DIRECT_OUTPUT_ENABLED === 'true';
}
export function adminManagedDestination() {
    return process.env.DIRECT_OUTPUT_ADMIN_MANAGED === 'true';
}
export function encoderAuthorized(request: Request) {
    const expected = process.env.ENCODER_CONTROL_TOKEN;
    const actual = request.headers.get('authorization')?.replace(/^Bearer /, '') ?? '';

    return Boolean(
        expected &&
        Buffer.byteLength(actual) === Buffer.byteLength(expected) &&
        timingSafeEqual(Buffer.from(actual), Buffer.from(expected)),
    );
}
export function validateDestination(
    endpoint: string,
    key: string,
    allowedHost = process.env.DIRECT_OUTPUT_ALLOWED_HOST,
) {
    const url = new URL(endpoint);

    if (
        !['rtmp:', 'rtmps:'].includes(url.protocol) ||
        !url.hostname ||
        (!adminManagedDestination() && (!allowedHost || url.hostname !== allowedHost)) ||
        url.username ||
        url.password ||
        url.search ||
        url.hash
    ) {
        throw new Error('Use an authorized RTMP or RTMPS destination');
    }

    if (!key || key.length > 512 || /\s/.test(key)) {
        throw new Error('Invalid stream key');
    }
    url.pathname = `${url.pathname.replace(/\/$/, '')}/${encodeURIComponent(key)}`;

    return { destination: url.toString(), host: url.hostname };
}
async function row() {
    const result = await (await getAtomicDb())
        .prepare('SELECT * FROM direct_output WHERE id=1')
        .first<DirectRow>();

    if (!result) {
        throw new Error('Direct output migration required');
    }

    return result;
}
export async function directStatus() {
    if (!directEnabled()) {
        return { enabled: false, state: 'disabled', configured: false };
    }
    const current = await row();
    const stale = !current.heartbeat_at || Date.now() - Date.parse(current.heartbeat_at) > 15000;

    return {
        enabled: true,
        configured: Boolean(current.encrypted_destination),
        destinationHost: current.destination_host,
        desired: current.desired,
        state: stale && current.desired === 'running' ? 'worker-unavailable' : current.state,
        error: current.error_code,
        heartbeat: current.heartbeat_at,
    };
}
export async function controlDirect(
    body: { action: string; endpoint?: string; key?: string },
    actor: string,
) {
    if (!directEnabled()) {
        throw new Error('Direct output is disabled');
    }
    const current = await row();
    const db = await getAtomicDb();
    const now = new Date().toISOString();
    let statement;

    if (body.action === 'configure') {
        if (current.desired !== 'stopped' || !['stopped', 'disabled'].includes(current.state)) {
            throw new Error('Stop the encoder before changing its destination');
        }
        const destination = validateDestination(body.endpoint ?? '', body.key ?? '');
        statement = db
            .prepare(
                'UPDATE direct_output SET encrypted_destination=?, destination_host=?,version=version+1,updated_at=? WHERE id=1 AND version=?',
            )
            .bind(encryptSecret(destination.destination), destination.host, now, current.version);
    } else if (['start', 'stop'].includes(body.action)) {
        if (body.action === 'start' && !current.encrypted_destination) {
            throw new Error('Configure a destination first');
        }
        statement = db
            .prepare(
                'UPDATE direct_output SET desired=?,version=version+1,error_code=NULL,updated_at=? WHERE id=1 AND version=?',
            )
            .bind(body.action === 'start' ? 'running' : 'stopped', now, current.version);
    } else {
        throw new Error('Unknown output action');
    }
    const guardId = randomUUID();
    await db.batch([
        db
            .prepare(
                'INSERT INTO planner_assertion(id,valid) VALUES(?, CASE WHEN (SELECT version FROM direct_output WHERE id=1)=? THEN 1 ELSE 0 END)',
            )
            .bind(guardId, current.version),
        statement,
        db
            .prepare(
                'INSERT INTO audit_log(id,actor,action,entity_type,entity_id,metadata,created_at) VALUES(?,?,?,?,?,?,?)',
            )
            .bind(
                randomUUID(),
                actor,
                `direct_output.${body.action}`,
                'direct_output',
                '1',
                '{"result":"success"}',
                now,
            ),
        db.prepare('DELETE FROM planner_assertion WHERE id=?').bind(guardId),
    ]);

    return directStatus();
}
export async function encoderConfiguration() {
    if (!directEnabled()) {
        return { enabled: false, desired: 'stopped' };
    }
    const current = await row();

    if (
        current.desired === 'running' &&
        !adminManagedDestination() &&
        current.destination_host !== process.env.DIRECT_OUTPUT_ALLOWED_HOST
    ) {
        return { enabled: false, desired: 'stopped' };
    }

    return {
        enabled: true,
        desired: current.desired,
        version: current.version,
        destination:
            current.desired === 'running' && current.encrypted_destination
                ? decryptSecret(current.encrypted_destination)
                : null,
        captureToken: current.desired === 'running' ? process.env.OUTPUT_CAPTURE_TOKEN : undefined,
    };
}
export async function encoderReport(body: { version: number; state: string; error?: string }) {
    if (
        !['stopped', 'connecting', 'streaming', 'retrying'].includes(body.state) ||
        !Number.isInteger(body.version)
    ) {
        throw new Error('Invalid encoder report');
    }
    const error = ['CAPTURE_FAILED', 'ENCODER_EXIT', 'CONTROL_UNAVAILABLE'].includes(
        body.error ?? '',
    )
        ? body.error
        : null;
    await (await getAtomicDb())
        .prepare(
            'UPDATE direct_output SET state=?,error_code=?,heartbeat_at=? WHERE id=1 AND version=?',
        )
        .bind(body.state, error, new Date().toISOString(), body.version)
        .run();
}
