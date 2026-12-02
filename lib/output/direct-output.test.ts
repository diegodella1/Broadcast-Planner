import { describe, expect, it } from 'vitest';
import { validateDestination, encoderAuthorized } from './direct-output';
describe('direct output boundaries', () => {
    it('accepts only the explicitly approved RTMPS host', () => {
        expect(
            validateDestination('rtmps://receiver.test/live', 'secret-key', 'receiver.test').host,
        ).toBe('receiver.test');
        expect(() =>
            validateDestination('rtmp://receiver.test/live', 'key', 'receiver.test'),
        ).toThrow();
        expect(() =>
            validateDestination('rtmps://youtube.example/live', 'key', 'receiver.test'),
        ).toThrow();
        expect(() => validateDestination('rtmps://receiver.test/live', 'key', '')).toThrow();
    });
    it('does not allow anonymous encoder access', () => {
        expect(encoderAuthorized(new Request('http://localhost/api/output/encoder'))).toBe(false);
    });
});
