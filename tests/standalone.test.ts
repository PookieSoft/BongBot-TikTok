import { vi, describe, it, expect, beforeEach } from 'vitest';

const FAKE_BOT = { user: null };
const SETTINGS = { username: 'nick' };
const mockBasicStart = vi.fn();
const mockReadSettings = vi.fn();
const mockStartLiveNotifier = vi.fn();

vi.doMock('@pookiesoft/bongbot-core', () => ({ basicStart: mockBasicStart }));
vi.doMock('../src/settings.js', () => ({ readSettings: mockReadSettings }));
vi.doMock('../src/live_notifier.js', () => ({ startLiveNotifier: mockStartLiveNotifier }));

describe('standalone (TikTok bot entry point)', () => {
    beforeEach(() => {
        vi.resetModules();
        vi.resetAllMocks();
        mockBasicStart.mockResolvedValue(FAKE_BOT);
        mockReadSettings.mockReturnValue(SETTINGS);
    });

    it('starts a bot without commands, and the notifier', async () => {
        await import('../src/standalone.js');
        expect(mockBasicStart).toHaveBeenCalledExactlyOnceWith('PookieSoft', 'BongBot-TikTok', expect.any(Function));
        expect(mockBasicStart.mock.calls[0][2]()).toEqual([]);
        expect(mockStartLiveNotifier).toHaveBeenCalledExactlyOnceWith(FAKE_BOT, { settings: SETTINGS });
    });

    it('does not go online with wrong settings', async () => {
        mockReadSettings.mockImplementation(() => {
            throw new Error('LIVE_DISPLAY_NAME is required');
        });
        await expect(import('../src/standalone.js')).rejects.toThrow('LIVE_DISPLAY_NAME is required');
        expect(mockBasicStart).not.toHaveBeenCalled();
    });
});
