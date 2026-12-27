import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { LOGGER } from '@pookiesoft/bongbot-core';
import type { Client } from 'discord.js';
import { startLiveNotifier } from '../src/live_notifier.js';
import type { LiveSettings } from '../src/settings.js';

const MINUTE_MS = 60_000;
const LIVE = { isLive: true, avatarUrl: 'https://example.com/avatar.jpg' };
const SETTINGS: LiveSettings = {
    username: 'nick',
    displayName: 'Nick',
    channelIds: ['1', '2'],
    startHour: 15,
    endHour: 18,
    links: [{ name: 'TikTok', url: 'https://www.tiktok.com/@nick/live' }],
};

describe('startLiveNotifier', () => {
    const findProfile = vi.fn();
    const send = vi.fn();
    const fetchChannel = vi.fn();
    const logger = { info: vi.fn(), debug: vi.fn(), error: vi.fn() };
    const client = {
        version: 'v1.0.0',
        user: { displayAvatarURL: () => 'https://example.com/bot.jpg' },
        channels: { fetch: fetchChannel },
    } as unknown as Client;

    beforeEach(() => {
        vi.resetAllMocks();
        vi.useFakeTimers({ now: new Date(2026, 0, 1, 15) });
        findProfile.mockResolvedValue(LIVE);
        fetchChannel.mockResolvedValue({ isSendable: () => true, send });
    });

    afterEach(() => vi.useRealTimers());

    function start(settings: Partial<LiveSettings> = {}) {
        startLiveNotifier(client, { settings: { ...SETTINGS, ...settings }, findProfile, logger });
    }

    async function runMinutes(minutes: number) {
        await vi.advanceTimersByTimeAsync(minutes * MINUTE_MS);
    }

    function getEmbed() {
        return send.mock.calls[0][0].embeds[0].toJSON();
    }

    it('tells every channel once when the streamer goes live', async () => {
        findProfile.mockResolvedValueOnce({ isLive: false });
        start();
        await runMinutes(1);
        expect(send).not.toHaveBeenCalled();
        await runMinutes(5);
        expect(findProfile).toHaveBeenCalledWith('nick');
        expect(fetchChannel.mock.calls).toEqual([['1'], ['2']]);
        expect(send).toHaveBeenCalledTimes(2);
    });

    it('mentions everyone and shows who is live', async () => {
        start();
        await runMinutes(1);
        expect(send.mock.calls[0][0]).toMatchObject({
            content: '@everyone',
            allowedMentions: { parse: ['everyone'] },
        });
        expect(getEmbed()).toMatchObject({
            title: '🎵 Live Notification',
            fields: [{ name: '⏱️ Nick is live!', value: 'Watch on [TikTok](https://www.tiktok.com/@nick/live) now!' }],
            thumbnail: { url: LIVE.avatarUrl },
            footer: { text: 'BongBot • v1.0.0', icon_url: 'https://example.com/bot.jpg' },
        });
    });

    it('joins several links into a sentence', async () => {
        const links = ['A', 'B', 'C'].map((name) => ({ name, url: `https://${name}.test` }));
        start({ links });
        await runMinutes(1);
        expect(getEmbed().fields[0].value).toBe(
            'Watch on [A](https://A.test), [B](https://B.test) or [C](https://C.test) now!'
        );
    });

    it('works with a plain client and a user without a picture', async () => {
        findProfile.mockResolvedValue({ isLive: true });
        const plainClient = { user: null, channels: { fetch: fetchChannel } } as unknown as Client;
        startLiveNotifier(plainClient, { settings: SETTINGS, findProfile, logger });
        await runMinutes(1);
        expect(getEmbed()).toMatchObject({ footer: { text: 'BongBot • dev build' } });
        expect(getEmbed().thumbnail).toBeUndefined();
    });

    it('notifies again the next day', async () => {
        start({ channelIds: ['1'] });
        await runMinutes(1);
        await runMinutes(24 * 60);
        expect(send).toHaveBeenCalledTimes(2);
    });

    it.each([
        ['before the first hour', 14, 0],
        ['in the first hour', 15, 1],
        ['in the last hour', 18, 1],
        ['after the last hour', 19, 0],
    ])('%s, checks %i:30 %i time(s)', async (_description, hour, checks) => {
        vi.setSystemTime(new Date(2026, 0, 1, hour, 30));
        start();
        await runMinutes(1);
        expect(findProfile).toHaveBeenCalledTimes(checks);
    });

    it('tries again a minute after a failed lookup', async () => {
        findProfile.mockRejectedValueOnce(new Error('TikTok is down'));
        start();
        await runMinutes(1);
        expect(logger.debug).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('TikTok is down'));
        await runMinutes(1);
        expect(send).toHaveBeenCalledTimes(2);
    });

    it.each([
        ['cannot be fetched', () => Promise.reject(new Error('Missing Access'))],
        ['does not exist', async () => null],
        ['cannot be posted in', async () => ({ isSendable: () => false })],
        ['refuses the message', async () => ({ isSendable: () => true, send: () => Promise.reject(new Error('No')) })],
    ])('logs a channel that %s, and still tells the others', async (_description, fetchBroken) => {
        fetchChannel.mockImplementationOnce(fetchBroken);
        start();
        await runMinutes(1);
        expect(logger.error).toHaveBeenCalledExactlyOnceWith(
            expect.objectContaining({ message: expect.stringContaining('channel 1') })
        );
        expect(send).toHaveBeenCalledOnce();
    });

    it('stays off without a username', async () => {
        vi.stubEnv('TIKTOK_USERNAME', '');
        const info = vi.spyOn(LOGGER.default, 'info');
        startLiveNotifier(client);
        vi.unstubAllEnvs();
        expect(info).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('TIKTOK_USERNAME'));
        expect(vi.getTimerCount()).toBe(0);
    });
});
