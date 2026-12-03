import { describe, expect, it } from 'vitest';
import { validateDestination, encoderAuthorized } from './direct-output';
describe('direct output boundaries', () => {
    it('accepts RTMP and RTMPS only on the explicitly approved host', () => {
        expect(
            validateDestination('rtmps://receiver.test/live', 'secret-key', 'receiver.test').host,
        ).toBe('receiver.test');
        expect(validateDestination('rtmp://receiver.test/live', 'key', 'receiver.test').host).toBe(
            'receiver.test',
        );
        expect(() =>
            validateDestination('rtmps://youtube.example/live', 'key', 'receiver.test'),
        ).toThrow();
        expect(() => validateDestination('rtmps://receiver.test/live', 'key', '')).toThrow();
    });
    it('rejects URLs with embedded credentials or unsupported protocols', () => {
        for (const endpoint of [
            'https://receiver.test/live',
            'rtmps://user:pass@receiver.test/live',
            'rtmps://receiver.test/live?key=secret',
        ]) {
            expect(() => validateDestination(endpoint, 'key', 'receiver.test')).toThrow();
        }
    });
    it('does not allow anonymous encoder access', () => {
        expect(encoderAuthorized(new Request('http://localhost/api/output/encoder'))).toBe(false);
    });
});
