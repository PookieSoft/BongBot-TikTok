import { vi, describe, it, expect } from 'vitest';

const BOT = {};
const COMMANDS = [{ data: { name: 'register' } }];
const basicStart = vi.fn();
const commandBuilder = vi.fn().mockReturnValue(['command JSON']);
const startLiveNotifications = vi.fn().mockReturnValue(COMMANDS);

vi.doMock('@pookiesoft/bongbot-core', () => ({ basicStart, commandBuilder }));
vi.doMock('../src/live_notifications.js', () => ({ startLiveNotifications }));

describe('standalone (TikTok bot entry point)', () => {
    it('starts a bot with the notifications and their commands', async () => {
        await import('../src/standalone.js');
        expect(basicStart).toHaveBeenCalledExactlyOnceWith('PookieSoft', 'BongBot-TikTok', expect.any(Function));
        expect(basicStart.mock.calls[0][2](BOT)).toEqual(['command JSON']);
        expect(startLiveNotifications).toHaveBeenCalledExactlyOnceWith(BOT);
        expect(commandBuilder).toHaveBeenCalledExactlyOnceWith(BOT, COMMANDS);
    });
});
