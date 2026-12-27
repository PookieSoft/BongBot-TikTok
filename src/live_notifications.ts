import type { LiveCommand } from './commands.js';
import type { NotifierClient, NotifierLogger } from './stream_watcher.js';
import type { ProfileLookup } from './tiktok_profile.js';

/** Starts checking the registered streamers. Returns the commands that manage them, for the bot to register. */
export function startLiveNotifications(_client: NotifierClient, _options: LiveNotificationsOptions): LiveCommand[] {
    return [];
}

export interface LiveNotificationsOptions {
    databasePath: string;
    /** how to find out whether a streamer is live */
    findProfile: ProfileLookup;
    logger: NotifierLogger;
}
