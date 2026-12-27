import { Colors, EmbedBuilder } from 'discord.js';
import type { Client } from 'discord.js';
import type { Registration, StreamerStore } from './streamer_store.js';
import type { ProfileLookup, TikTokProfile } from './tiktok_profile.js';

const CHECK_INTERVAL_MS = 2 * 60_000;
/** A stream that starts this soon after the last one is taken for a dropped connection. */
const DROPPED_STREAM_MS = 15 * 60_000;
const LINK_LIST = new Intl.ListFormat('en-GB', { type: 'disjunction' });

/** Checks every streamer all day. Returns a function that stops it. */
export function watchStreams({ client, store, findProfile, logger }: WatcherOptions): () => void {
    /** spreads the lookups, as TikTok blocks clients that ask too often */
    function checkAll() {
        const usernames = store.listUsernames();
        usernames.forEach((username, index) => {
            setTimeout(() => check(username).catch(logFailure), (index * CHECK_INTERVAL_MS) / usernames.length);
        });
    }

    function logFailure(error: unknown) {
        logger.error(new Error(`Could not check the streamers: ${error}`));
    }

    async function check(username: string) {
        let profile: TikTokProfile;
        try {
            profile = await findProfile(username);
        } catch (error) {
            logger.debug(`Could not check whether @${username} is live: ${error}`);
            return;
        }
        const { roomId } = profile;
        if (!roomId) return;
        const registrations = store.listByUsername(username);
        const now = Date.now();
        store.recordLive(username, roomId, now);
        for (const registration of registrations) {
            if (registration.roomId === roomId || now - registration.lastLiveAt <= DROPPED_STREAM_MS) continue;
            try {
                await notify(client, registration, profile);
            } catch (error) {
                const { channelId } = registration;
                logger.error(new Error(`Could not announce @${username} in channel ${channelId}: ${error}`));
            }
        }
    }

    const timer = setInterval(() => {
        try {
            checkAll();
        } catch (error) {
            logFailure(error);
        }
    }, CHECK_INTERVAL_MS);
    return () => clearInterval(timer);
}

async function notify(client: NotifierClient, registration: Registration, profile: TikTokProfile) {
    const channel = await client.channels.fetch(registration.channelId);
    if (!channel?.isSendable()) throw new Error('The bot cannot send messages there');
    const embed = new EmbedBuilder()
        .setTitle('🎵 Live Notification')
        .setColor(Colors.Purple)
        .setThumbnail(profile.avatarUrl ?? null)
        .addFields({
            name: `⏱️ ${profile.displayName} is live!`,
            value: `Watch on ${buildLinks(registration)} now!`,
        })
        .setFooter({ text: `BongBot • ${client.version ?? 'dev build'}`, iconURL: client.user?.displayAvatarURL() })
        .setTimestamp();
    await channel.send({ content: '@everyone', embeds: [embed], allowedMentions: { parse: ['everyone'] } });
}

function buildLinks({ username, twitch, instagram }: Registration): string {
    const links = [`[TikTok](https://www.tiktok.com/@${username}/live)`];
    if (twitch) links.push(`[Twitch](https://www.twitch.tv/${twitch})`);
    if (instagram) links.push(`[Instagram](https://www.instagram.com/${instagram}/live)`);
    return LINK_LIST.format(links);
}

export interface WatcherOptions {
    client: NotifierClient;
    store: StreamerStore;
    findProfile: ProfileLookup;
    logger: NotifierLogger;
}

/** Any discord.js client will do. BongBot's also has a version, for the footer. */
export type NotifierClient = Pick<Client, 'user' | 'channels'> & { version?: string };

export interface NotifierLogger {
    debug(message: string): void;
    error(error: Error): void;
}
