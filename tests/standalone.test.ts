import { vi, describe, it, expect } from 'vitest';

const FAKE_BOT = { user: null };
const COMMANDS = [{ data: { name: 'register' } }];
const mockBasicStart = vi.fn();
const mockCommandBuilder = vi.fn(() => ['command JSON']);
const mockStartLiveNotifications = vi.fn(() => COMMANDS);

vi.doMock('@pookiesoft/bongbot-core', () => ({ basicStart: mockBasicStart, commandBuilder: mockCommandBuilder }));
vi.doMock('../src/live_notifications.js', () => ({ startLiveNotifications: mockStartLiveNotifications }));
vi.doMock('../src/live_notifier.js', () => ({ startLiveNotifier: vi.fn() }));

describe('standalone (TikTok bot entry point)', () => {
    it('starts a bot with the commands and the notifications', async () => {
        await import('../src/standalone.js');
        expect(mockBasicStart).toHaveBeenCalledExactlyOnceWith('PookieSoft', 'BongBot-TikTok', expect.any(Function));
        expect(mockBasicStart.mock.calls[0][2](FAKE_BOT)).toEqual(['command JSON']);
        expect(mockStartLiveNotifications).toHaveBeenCalledExactlyOnceWith(FAKE_BOT);
        expect(mockCommandBuilder).toHaveBeenCalledExactlyOnceWith(FAKE_BOT, COMMANDS);
    });
});
