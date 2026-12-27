import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { openSqliteDatabase } from '@pookiesoft/bongbot-core';
import { watchStreams } from '../src/stream_watcher.js';
import { StreamerStore } from '../src/streamer_store.js';
import type { Streamer } from '../src/streamer_store.js';

const MINUTE_MS = 60_000;
const NICK: Streamer = { username: 'nick', channelId: 'c1', guildId: 'g1', twitch: null, instagram: null };
const OFFLINE = { displayName: 'Nick' };

describe('watchStreams', () => {
    const findProfile = vi.fn();
    let store: StreamerStore;
    let stop: () => void;

    beforeEach(async () => {
        vi.resetAllMocks();
        vi.useFakeTimers({ now: new Date(2026, 0, 1, 3) });
        findProfile.mockResolvedValue(OFFLINE);
        store = new StreamerStore(openSqliteDatabase(':memory:'));
        store.register(NICK);
        stop = watchStreams({ store, findProfile });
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
});
