import type { Client } from 'discord.js';
import type { StreamerStore } from './streamer_store.js';
import type { ProfileLookup } from './tiktok_profile.js';

const CHECK_INTERVAL_MS = 2 * 60_000;

/** Checks every streamer all day. Returns a function that stops it. */
export function watchStreams({ store, findProfile }: WatcherOptions): () => void {
    /** spreads the lookups, as TikTok blocks clients that ask too often */
    function checkAll() {
        const usernames = store.listUsernames();
        usernames.forEach((username, index) => {
            setTimeout(() => findProfile(username), (index * CHECK_INTERVAL_MS) / usernames.length);
        });
    }

    const timer = setInterval(checkAll, CHECK_INTERVAL_MS);
    return () => clearInterval(timer);
}

export interface WatcherOptions {
    client: NotifierClient;
    store: StreamerStore;
    findProfile: ProfileLookup;
}

export type NotifierClient = Pick<Client, 'channels'>;
