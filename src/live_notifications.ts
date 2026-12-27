import { onShutdown, openSqliteDatabase } from '@pookiesoft/bongbot-core';
import { createCommands } from './commands.js';
import { watchStreams } from './stream_watcher.js';
import { StreamerStore } from './streamer_store.js';
import type { LiveCommand } from './commands.js';
import type { NotifierClient, NotifierLogger } from './stream_watcher.js';
import type { ProfileLookup } from './tiktok_profile.js';

/** Starts checking the registered streamers. Returns the commands that manage them, for the bot to register. */
export function startLiveNotifications(
    client: NotifierClient,
    {
        databasePath = process.env.TIKTOK_DATABASE_PATH || './data/tiktok.db',
        findProfile,
        logger,
    }: LiveNotificationsOptions
): LiveCommand[] {
    const store = new StreamerStore(openSqliteDatabase(databasePath));
    const stop = watchStreams({ client, store, findProfile, logger });
    onShutdown('the live notifications', () => {
        stop();
        store.close();
    });
    return createCommands(store, findProfile);
}

export interface LiveNotificationsOptions {
    databasePath?: string;
    /** how to find out whether a streamer is live */
    findProfile: ProfileLookup;
    logger: NotifierLogger;
}
