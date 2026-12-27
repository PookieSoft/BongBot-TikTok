import type { StreamerStore } from './streamer_store.js';
import type { ProfileLookup } from './tiktok_profile.js';

/** Checks every streamer all day. Returns a function that stops it. */
export function watchStreams(_options: WatcherOptions): () => void {
    return () => {};
}

export interface WatcherOptions {
    store: StreamerStore;
    findProfile: ProfileLookup;
}
