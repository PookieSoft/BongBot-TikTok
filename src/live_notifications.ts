import { Caller, LOGGER, onShutdown, openSqliteDatabase } from '@pookiesoft/bongbot-core';
import { createCommands } from './commands.js';
import { watchStreams } from './stream_watcher.js';
import { StreamerStore } from './streamer_store.js';
import { createProfileLookup } from './tiktok_profile.js';
import type { LiveCommand } from './commands.js';
import type { NotifierClient, NotifierLogger } from './stream_watcher.js';
import type { ProfileLookup } from './tiktok_profile.js';

/** Starts checking the registered streamers. Returns the commands that manage them, for the bot to register. */
export function startLiveNotifications(
    client: NotifierClient,
    {
        databasePath = process.env.TIKTOK_DATABASE_PATH || './data/tiktok.db',
        findProfile = createProfileLookup(new Caller()),
        logger = LOGGER.default,
    }: LiveNotificationsOptions = {}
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
    /** defaults to TIKTOK_DATABASE_PATH, then ./data/tiktok.db */
    databasePath?: string;
    /** how to find out whether a streamer is live; defaults to reading their TikTok page */
    findProfile?: ProfileLookup;
    /** defaults to bongbot-core's logger */
    logger?: NotifierLogger;
}
