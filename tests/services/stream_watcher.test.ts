import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { openSqliteDatabase } from '@pookiesoft/bongbot-core';
import type { Client } from 'discord.js';
import { SqliteStreamerStore } from '../../src/providers/sqlite_streamer_store.js';
import { watchStreams } from '../../src/services/stream_watcher.js';
import type { Streamer, StreamerStore } from '../../src/providers/types.js';

const MINUTE_MS = 60_000;
const NICK: Streamer = { username: 'nick', channelId: 'c1', guildId: 'g1', twitch: null, instagram: null };
const OFFLINE = { displayName: 'Nick' };
const LIVE = { roomId: 'room1', displayName: 'Nick' };

describe('watchStreams', () => {
    const findProfile = vi.fn();
    const send = vi.fn();
    const fetchChannel = vi.fn();
    const logger = { debug: vi.fn(), error: vi.fn() };
    const client = {
        version: 'v1.0.0',
        user: { displayAvatarURL: () => 'https://example.com/bot.jpg' },
        channels: { fetch: fetchChannel },
    } as unknown as Client;
    let store: StreamerStore;
    let stop: () => void;

    beforeEach(async () => {
        vi.resetAllMocks();
        vi.useFakeTimers({ now: new Date(2026, 0, 1, 3) });
        findProfile.mockResolvedValue(OFFLINE);
        fetchChannel.mockResolvedValue({ isSendable: () => true, send });
        store = new SqliteStreamerStore(openSqliteDatabase(':memory:'));
        store.register(NICK);
        stop = watchStreams({ client, store, findProfile, logger });
        // a check starts just after its timer fires
        await vi.advanceTimersByTimeAsync(1_000);
    });

    afterEach(() => {
        stop();
        store.close();
        vi.useRealTimers();
    });

    async function runMinutes(minutes: number) {
        await vi.advanceTimersByTimeAsync(minutes * MINUTE_MS);
    }

    function getEmbed() {
        return send.mock.calls[0][0].embeds?.[0].toJSON();
    }

    it('checks a streamer every 2 minutes, at any hour', async () => {
        await runMinutes(24 * 60);
        expect(findProfile).toHaveBeenCalledTimes(720);
        expect(findProfile).toHaveBeenCalledWith('nick');
    });

    it('stops checking when told to', async () => {
        stop();
        await runMinutes(2);
        expect(findProfile).not.toHaveBeenCalled();
    });

    it('spreads the checks of several streamers', async () => {
        store.register({ ...NICK, username: 'zoe' });
        await runMinutes(2);
        expect(findProfile.mock.calls).toEqual([['nick']]);
        await runMinutes(1);
        expect(findProfile.mock.calls).toEqual([['nick'], ['zoe']]);
    });

    it('mentions everyone in every channel of a live streamer', async () => {
        store.register({ ...NICK, channelId: 'c2' });
        findProfile.mockResolvedValue(LIVE);
        await runMinutes(2);
        expect(fetchChannel.mock.calls).toEqual([['c1'], ['c2']]);
        expect(send).toHaveBeenCalledTimes(2);
        expect(send).toHaveBeenCalledWith(
            expect.objectContaining({ content: '@everyone', allowedMentions: { parse: ['everyone'] } })
        );
    });

    it('says nothing while the streamer is offline', async () => {
        await runMinutes(2);
        expect(send).not.toHaveBeenCalled();
    });

    it('announces a stream once, however long it lasts', async () => {
        findProfile.mockResolvedValue(LIVE);
        await runMinutes(48 * 60);
        expect(send).toHaveBeenCalledOnce();
    });

    it('does not announce a stream that only dropped for a while', async () => {
        findProfile.mockResolvedValue(LIVE);
        await runMinutes(2);
        findProfile.mockResolvedValue(OFFLINE);
        await runMinutes(12);
        findProfile.mockResolvedValue({ ...LIVE, roomId: 'room2' });
        await runMinutes(60);
        expect(send).toHaveBeenCalledOnce();
    });

    it('announces a second stream on the same day', async () => {
        findProfile.mockResolvedValue(LIVE);
        await runMinutes(2);
        findProfile.mockResolvedValue(OFFLINE);
        await runMinutes(16);
        findProfile.mockResolvedValue({ ...LIVE, roomId: 'room2' });
        await runMinutes(2);
        expect(send).toHaveBeenCalledTimes(2);
    });

    it('shows who is live', async () => {
        findProfile.mockResolvedValue({ ...LIVE, avatarUrl: 'https://example.com/avatar.jpg' });
        await runMinutes(2);
        expect(getEmbed()).toMatchObject({
            title: '🎵 Live Notification',
            fields: [{ name: '⏱️ Nick is live!', value: 'Watch on [TikTok](https://www.tiktok.com/@nick/live) now!' }],
            thumbnail: { url: 'https://example.com/avatar.jpg' },
        });
    });

    it('links to the other accounts', async () => {
        store.register({ ...NICK, twitch: 'nick_tv', instagram: 'nick.pics' });
        findProfile.mockResolvedValue(LIVE);
        await runMinutes(2);
        expect(getEmbed().fields[0].value).toBe(
            'Watch on [TikTok](https://www.tiktok.com/@nick/live), [Twitch](https://www.twitch.tv/nick_tv) or [Instagram](https://www.instagram.com/nick.pics/live) now!'
        );
    });

    it("signs the message with the bot's version and picture", async () => {
        findProfile.mockResolvedValue(LIVE);
        await runMinutes(2);
        expect(getEmbed().footer).toEqual({ text: 'BongBot • v1.0.0', icon_url: 'https://example.com/bot.jpg' });
    });

    it('signs the message of a plain client as a dev build', async () => {
        stop();
        stop = watchStreams({ client: { user: null, channels: client.channels }, store, findProfile, logger });
        findProfile.mockResolvedValue(LIVE);
        await runMinutes(3);
        expect(getEmbed().footer).toEqual({ text: 'BongBot • dev build' });
    });

    it('logs a failed lookup, and still announces the others', async () => {
        store.register({ ...NICK, username: 'zoe', channelId: 'c2' });
        findProfile.mockRejectedValueOnce(new Error('TikTok is down')).mockResolvedValue(LIVE);
        await runMinutes(3);
        expect(logger.debug).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(/@nick.*TikTok is down/));
        expect(fetchChannel.mock.calls).toEqual([['c2']]);
        expect(send).toHaveBeenCalledOnce();
    });

    it('logs a channel that refuses the message, and still tells the others', async () => {
        store.register({ ...NICK, channelId: 'c2' });
        findProfile.mockResolvedValue(LIVE);
        send.mockRejectedValueOnce(new Error('Missing Permissions'));
        await runMinutes(2);
        expect(logger.error).toHaveBeenCalledExactlyOnceWith(
            expect.objectContaining({ message: expect.stringMatching(/@nick.*channel c1.*Missing Permissions/) })
        );
        expect(send).toHaveBeenCalledTimes(2);
    });

    it.each([
        ['does not exist', null],
        ['cannot be posted in', { isSendable: () => false }],
    ])('logs a channel that %s', async (_description, channel) => {
        findProfile.mockResolvedValue(LIVE);
        fetchChannel.mockResolvedValue(channel);
        await runMinutes(2);
        expect(logger.error).toHaveBeenCalledExactlyOnceWith(
            expect.objectContaining({ message: expect.stringContaining('channel c1') })
        );
    });

    it('logs a storage failure instead of crashing the bot', async () => {
        store.close();
        await runMinutes(2);
        expect(logger.error).toHaveBeenCalledExactlyOnceWith(
            expect.objectContaining({ message: expect.stringContaining('database is not open') })
        );
    });

    it('logs a storage failure during a lookup', async () => {
        findProfile.mockImplementation(async () => {
            store.close();
            return LIVE;
        });
        await runMinutes(2);
        expect(logger.error).toHaveBeenCalledExactlyOnceWith(
            expect.objectContaining({ message: expect.stringContaining('database is not open') })
        );
    });

    it('drops the checks that are still waiting when it stops', async () => {
        store.register({ ...NICK, username: 'zoe' });
        await runMinutes(2);
        stop();
        await runMinutes(2);
        expect(findProfile.mock.calls).toEqual([['nick']]);
    });

    it('unregisters an account that was missing for a whole day', async () => {
        findProfile.mockResolvedValue(undefined);
        await runMinutes(24 * 60 - 2);
        expect(store.listUsernames()).toEqual(['nick']);
        await runMinutes(2);
        expect(store.listUsernames()).toEqual([]);
    });

    it('keeps an account that was found again within the day', async () => {
        findProfile.mockResolvedValue(undefined);
        await runMinutes(23 * 60);
        findProfile.mockResolvedValueOnce(OFFLINE);
        await runMinutes(23 * 60);
        expect(store.listUsernames()).toEqual(['nick']);
    });

    it('tells the channel once about a missing account, without mentioning anyone', async () => {
        store.register({ ...NICK, username: 'a_b', channelId: 'c2' });
        store.unregister('nick', 'c1');
        findProfile.mockResolvedValue(undefined);
        await runMinutes(48 * 60);
        expect(fetchChannel.mock.calls).toEqual([['c2']]);
        expect(send).toHaveBeenCalledExactlyOnceWith({
            content:
                'I can no longer find @a\\_b on TikTok, so I stopped checking. If they changed their name, use `/register` with the new one.',
            allowedMentions: { parse: [] },
        });
    });

    it('logs a channel that cannot hear about a missing account, and still tells the others', async () => {
        store.register({ ...NICK, channelId: 'c2' });
        findProfile.mockResolvedValue(undefined);
        send.mockRejectedValueOnce(new Error('Missing Permissions'));
        await runMinutes(24 * 60);
        expect(logger.error).toHaveBeenCalledExactlyOnceWith(
            expect.objectContaining({ message: expect.stringMatching(/@nick.*channel c1.*Missing Permissions/) })
        );
        expect(send).toHaveBeenCalledTimes(2);
        expect(store.listUsernames()).toEqual([]);
    });

    it('stays silent when it stops during a lookup', async () => {
        findProfile.mockImplementation(async () => {
            stop();
            store.close();
            return OFFLINE;
        });
        await runMinutes(2);
        expect(findProfile).toHaveBeenCalledOnce();
        expect(logger.error).not.toHaveBeenCalled();
    });

    it('neither counts a failed lookup as missing, nor starts the day again', async () => {
        findProfile.mockResolvedValue(undefined);
        await runMinutes(12 * 60);
        findProfile.mockRejectedValueOnce(new Error('TikTok is down'));
        await runMinutes(12 * 60);
        expect(store.listUsernames()).toEqual(['nick']);
        await runMinutes(2);
        expect(store.listUsernames()).toEqual([]);
    });
});
