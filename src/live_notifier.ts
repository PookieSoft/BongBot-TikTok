import { Colors, EmbedBuilder } from 'discord.js';
import { Caller, LOGGER } from '@pookiesoft/bongbot-core';
import type { Client } from 'discord.js';
import { readSettings } from './settings.js';
import { createProfileLookup } from './tiktok_profile.js';
import type { LiveSettings } from './settings.js';
import type { ProfileLookup, TikTokProfile } from './tiktok_profile.js';

const CHECK_INTERVAL_MS = 60_000;
const LINK_LIST = new Intl.ListFormat('en-GB', { type: 'disjunction' });

/** Checks TikTok every minute during the live hours, and tells each channel at most once a day. */
export function startLiveNotifier(
    client: NotifierClient,
    {
        settings = readSettings(),
        findProfile = createProfileLookup(new Caller()),
        logger = LOGGER.default,
    }: LiveNotifierOptions = {}
): void {
    if (!settings) {
        logger.info('TIKTOK_USERNAME is not set, so live notifications are off');
        return;
    }
    const { username, channelIds, startHour, endHour } = settings;
    let notifiedOn: string | undefined;

    setInterval(async () => {
        const now = new Date();
        const today = now.toDateString();
        if (now.getHours() < startHour || now.getHours() > endHour || notifiedOn === today) return;
        let profile: TikTokProfile;
        try {
            profile = await findProfile(username);
        } catch (error) {
            logger.debug(`Could not check whether @${username} is live: ${error}`);
            return;
        }
        if (!profile.isLive) return;
        notifiedOn = today;
        for (const channelId of channelIds) {
            try {
                await notify(client, channelId, settings, profile.avatarUrl);
            } catch (error) {
                logger.error(new Error(`Could not send the live notification to channel ${channelId}: ${error}`));
            }
        }
    }, CHECK_INTERVAL_MS);
}

async function notify(client: NotifierClient, channelId: string, settings: LiveSettings, avatarUrl?: string) {
    const channel = await client.channels.fetch(channelId);
    if (!channel?.isSendable()) throw new Error('The bot cannot send messages there');
    const links = settings.links.map(({ name, url }) => `[${name}](${url})`);
    const embed = new EmbedBuilder()
        .setTitle('🎵 Live Notification')
        .setColor(Colors.Purple)
        .setThumbnail(avatarUrl ?? null)
        .addFields({ name: `⏱️ ${settings.displayName} is live!`, value: `Watch on ${LINK_LIST.format(links)} now!` })
        .setFooter({
            text: `BongBot • ${client.version ?? 'dev build'}`,
            iconURL: client.user?.displayAvatarURL(),
        })
        .setTimestamp();
    await channel.send({ content: '@everyone', embeds: [embed], allowedMentions: { parse: ['everyone'] } });
}

/** Any discord.js client will do. BongBot's also has a version, for the footer. */
export type NotifierClient = Pick<Client, 'user' | 'channels'> & { version?: string };

export interface LiveNotifierOptions {
    /** defaults to the environment; see `readSettings` */
    settings?: LiveSettings;
    /** how to find out whether the streamer is live; defaults to reading their TikTok page */
    findProfile?: ProfileLookup;
    /** defaults to bongbot-core's logger */
    logger?: NotifierLogger;
}

export interface NotifierLogger {
    info(message: string): void;
    debug(message: string): void;
    error(error: Error): void;
}
