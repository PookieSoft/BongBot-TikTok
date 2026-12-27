import { Caller, LOGGER, onShutdown, openSqliteDatabase } from '@pookiesoft/bongbot-core';
import { createRegisterCommand } from './commands/register.js';
import { createStreamersCommand } from './commands/streamers.js';
import { createUnregisterCommand } from './commands/unregister.js';
import { SqliteStreamerStore } from './providers/sqlite_streamer_store.js';
import { createProfileLookup } from './providers/tiktok_profile.js';
import { watchStreams } from './services/stream_watcher.js';
import type {
    BaseMessageOptions,
    ChatInputCommandInteraction,
    Client,
    MessageFlags,
    SlashCommandOptionsOnlyBuilder,
} from 'discord.js';
import type { ProfileLookup } from './providers/types.js';

/** Starts checking the registered streamers. Returns the commands that manage them, for the bot to register. */
export function startLiveNotifications(
    client: NotifierClient,
    {
        databasePath = process.env.TIKTOK_DATABASE_PATH || './data/tiktok.db',
        findProfile = createProfileLookup(new Caller()),
        logger = LOGGER.default,
    }: LiveNotificationsOptions = {}
): LiveCommand[] {
    const store = new SqliteStreamerStore(openSqliteDatabase(databasePath));
    const stop = watchStreams({ client, store, findProfile, logger });
    onShutdown('the live notifications', () => {
        stop();
        store.close();
    });
    return [createRegisterCommand(store, findProfile), createUnregisterCommand(store), createStreamersCommand(store)];
}

export interface LiveNotificationsOptions {
    /** defaults to TIKTOK_DATABASE_PATH, then ./data/tiktok.db */
    databasePath?: string;
    /** how to find out whether a streamer is live; defaults to reading their TikTok page */
    findProfile?: ProfileLookup;
    /** defaults to bongbot-core's logger */
    logger?: NotifierLogger;
}

/** The command shape that bongbot-core registers. */
export interface LiveCommand {
    data: SlashCommandOptionsOnlyBuilder;
    execute(interaction: ChatInputCommandInteraction): Promise<BaseMessageOptions>;
    /** makes bongbot-core answer privately */
    msgFlag?: MessageFlags.Ephemeral;
    /** what BongBot's `/help` shows */
    fullDesc: { description: string; options: { name: string; description: string }[] };
}

/** Any discord.js client will do. BongBot's also has a version, for the footer. */
export type NotifierClient = Pick<Client, 'user' | 'channels'> & { version?: string };

export interface NotifierLogger {
    debug(message: string): void;
    error(error: Error): void;
}
