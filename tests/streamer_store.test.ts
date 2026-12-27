import { describe, it, expect, beforeEach } from 'vitest';
import { openSqliteDatabase } from '@pookiesoft/bongbot-core';
import { StreamerStore } from '../src/streamer_store.js';

describe('StreamerStore', () => {
    let store: StreamerStore;

    beforeEach(() => {
        store = new StreamerStore(openSqliteDatabase(':memory:'));
    });

    it('keeps a streamer in several channels', () => {
        store.register({ username: 'nick', channelId: 'c1' });
        store.register({ username: 'nick', channelId: 'c2' });
        store.register({ username: 'zoe', channelId: 'c1' });
        expect(store.listByUsername('nick')).toEqual([
            { username: 'nick', channelId: 'c1' },
            { username: 'nick', channelId: 'c2' },
        ]);
    });
});
