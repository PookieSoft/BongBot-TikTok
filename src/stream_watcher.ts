import type { Client } from 'discord.js';
import type { StreamerStore } from './streamer_store.js';
import type { ProfileLookup } from './tiktok_profile.js';

const CHECK_INTERVAL_MS = 2 * 60_000;
/** A stream that starts this soon after the last one is taken for a dropped connection. */
const DROPPED_STREAM_MS = 15 * 60_000;

/** Checks every streamer all day. Returns a function that stops it. */
export function watchStreams({ client, store, findProfile }: WatcherOptions): () => void {
    /** spreads the lookups, as TikTok blocks clients that ask too often */
    function checkAll() {
        const usernames = store.listUsernames();
        usernames.forEach((username, index) => {
            setTimeout(() => check(username), (index * CHECK_INTERVAL_MS) / usernames.length);
        });
    }

    async function check(username: string) {
        const { roomId } = await findProfile(username);
        if (!roomId) return;
        const registrations = store.listByUsername(username);
        const now = Date.now();
        store.recordLive(username, roomId, now);
        for (const registration of registrations) {
            if (registration.roomId === roomId || now - registration.lastLiveAt <= DROPPED_STREAM_MS) continue;
            await notify(client, registration.channelId);
        }
    }

    const timer = setInterval(checkAll, CHECK_INTERVAL_MS);
    return () => clearInterval(timer);
}

async function notify(client: NotifierClient, channelId: string) {
    const channel = await client.channels.fetch(channelId);
    if (channel?.isSendable()) await channel.send({ content: '@everyone', allowedMentions: { parse: ['everyone'] } });
}

export interface WatcherOptions {
    client: NotifierClient;
    store: StreamerStore;
    findProfile: ProfileLookup;
}

export type NotifierClient = Pick<Client, 'channels'>;
