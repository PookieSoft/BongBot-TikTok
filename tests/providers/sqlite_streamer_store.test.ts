import { describe, it, expect, beforeEach } from 'vitest';
import { openSqliteDatabase } from '@pookiesoft/bongbot-core';
import { SqliteStreamerStore } from '../../src/providers/sqlite_streamer_store.js';

const NICK = {
    username: 'nick',
    channelId: 'c1',
    guildId: 'g1',
    twitch: null,
    instagram: null,
    roomId: null,
    lastLiveAt: 0,
};

describe('SqliteStreamerStore', () => {
    let store: SqliteStreamerStore;

    beforeEach(() => {
        store = new SqliteStreamerStore(openSqliteDatabase(':memory:'));
    });

    it('keeps a streamer in several channels', () => {
        store.register(NICK);
        store.register({ ...NICK, channelId: 'c2' });
        store.register({ ...NICK, username: 'zoe' });
        expect(store.listByUsername('nick')).toEqual([NICK, { ...NICK, channelId: 'c2' }]);
    });

    it('keeps one registration per channel, with the newest links', () => {
        const linked = { ...NICK, twitch: 'nick_tv', instagram: 'nick.pics' };
        store.register(NICK);
        store.register(linked);
        expect(store.listByUsername('nick')).toEqual([linked]);
    });

    it('unregisters a streamer from one channel', () => {
        store.register(NICK);
        store.register({ ...NICK, channelId: 'c2' });
        store.unregister('nick', 'c1');
        expect(store.listByUsername('nick')).toEqual([{ ...NICK, channelId: 'c2' }]);
    });

    it('says whether there was a streamer to unregister', () => {
        store.register(NICK);
        expect(store.unregister('nick', 'c1')).toBe(true);
        expect(store.unregister('nick', 'c1')).toBe(false);
    });

    it('lists every username once', () => {
        store.register(NICK);
        store.register({ ...NICK, channelId: 'c2' });
        store.register({ ...NICK, username: 'zoe' });
        expect(store.listUsernames()).toEqual(['nick', 'zoe']);
    });

    it('lists the streamers of one server', () => {
        store.register(NICK);
        store.register({ ...NICK, username: 'zoe', channelId: 'c2', guildId: 'g2' });
        expect(store.listByGuild('g1')).toEqual([NICK]);
    });

    it('remembers the last stream in every channel', () => {
        store.register(NICK);
        store.register({ ...NICK, channelId: 'c2' });
        store.recordLive('nick', 'room1', 1_000);
        expect(store.listByUsername('nick')).toMatchObject([
            { channelId: 'c1', roomId: 'room1', lastLiveAt: 1_000 },
            { channelId: 'c2', roomId: 'room1', lastLiveAt: 1_000 },
        ]);
    });

    it('can be closed twice, as bongbot-core requires', () => {
        store.close();
        expect(() => store.close()).not.toThrow();
        expect(() => store.listUsernames()).toThrow('database is not open');
    });

    it('counts how often an account was missing', () => {
        store.recordMissing('zoe');
        expect(store.recordMissing('nick')).toBe(1);
        expect(store.recordMissing('nick')).toBe(2);
    });

    it('counts from the start again once an account was found', () => {
        store.recordMissing('nick');
        store.clearMissing('nick');
        expect(store.recordMissing('nick')).toBe(1);
    });
});
