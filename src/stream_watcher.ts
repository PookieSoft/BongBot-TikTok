import type { StreamerStore } from './streamer_store.js';
import type { ProfileLookup } from './tiktok_profile.js';

const CHECK_INTERVAL_MS = 2 * 60_000;

/** Checks every streamer all day. Returns a function that stops it. */
export function watchStreams({ store, findProfile }: WatcherOptions): () => void {
    const timer = setInterval(
        () => store.listUsernames().forEach((username) => findProfile(username)),
        CHECK_INTERVAL_MS
    );
    return () => clearInterval(timer);
}

export interface WatcherOptions {
    store: StreamerStore;
    findProfile: ProfileLookup;
}
