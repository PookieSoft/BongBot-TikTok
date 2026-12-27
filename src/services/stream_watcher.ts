import { Colors, EmbedBuilder, escapeMarkdown } from 'discord.js';
import type { MessageCreateOptions } from 'discord.js';
import type { NotifierClient, NotifierLogger } from '../live_notifications.js';
import type { StreamerStore } from '../providers/sqlite_streamer_store.js';
import type { ProfileLookup, Registration, TikTokProfile } from '../providers/types.js';

const CHECK_INTERVAL_MS = 2 * 60_000;
/** A stream that starts this soon after the last one is taken for a dropped connection. */
const DROPPED_STREAM_MS = 15 * 60_000;
/** a day of checks in a row */
const MISSING_CHECKS = (24 * 60 * 60_000) / CHECK_INTERVAL_MS;
const LINK_LIST = new Intl.ListFormat('en-GB', { type: 'disjunction' });

/** Checks every streamer all day. Returns a function that stops it. */
export function watchStreams({ client, store, findProfile, logger }: WatcherOptions): () => void {
    let stopped = false;

    /** spreads the lookups, as TikTok blocks clients that ask too often */
    async function checkAll() {
        const usernames = store.listUsernames();
        const checks = usernames.map(async (username, index) => {
            await new Promise((resolve) => setTimeout(resolve, (index * CHECK_INTERVAL_MS) / usernames.length));
            if (!stopped) await check(username);
        });
        await Promise.all(checks);
    }

    async function check(username: string) {
        let profile: TikTokProfile | undefined;
        try {
            profile = await findProfile(username);
        } catch (error) {
            logger.debug(`Could not check whether @${username} is live: ${error}`);
            return;
        }
        if (stopped) return;
        if (!profile) {
            if (store.recordMissing(username) >= MISSING_CHECKS) await removeMissing(username);
            return;
        }
        store.clearMissing(username);
        const { roomId } = profile;
        if (!roomId) return;
        const registrations = store.listByUsername(username);
        const now = Date.now();
        store.recordLive(username, roomId, now);
        for (const registration of registrations) {
            if (registration.roomId === roomId || now - registration.lastLiveAt <= DROPPED_STREAM_MS) continue;
            await send(username, registration.channelId, buildAnnouncement(client, registration, profile));
        }
    }

    async function removeMissing(username: string) {
        for (const { channelId } of store.listByUsername(username)) {
            store.unregister(username, channelId);
            await send(username, channelId, {
                content: `I can no longer find @${escapeMarkdown(username)} on TikTok, so I stopped checking. If they changed their name, use \`/register\` with the new one.`,
                allowedMentions: { parse: [] },
            });
        }
    }

    /** logs a failure, so that the other channels still get their message */
    async function send(username: string, channelId: string, message: MessageCreateOptions) {
        try {
            const channel = await client.channels.fetch(channelId);
            if (!channel?.isSendable()) throw new Error('The bot cannot send messages there');
            await channel.send(message);
        } catch (error) {
            logger.error(new Error(`Could not send the message about @${username} in channel ${channelId}: ${error}`));
        }
    }

    const timer = setInterval(() => {
        checkAll().catch((error) => logger.error(new Error(`Could not check the streamers: ${error}`)));
    }, CHECK_INTERVAL_MS);
    return () => {
        stopped = true;
        clearInterval(timer);
    };
}

function buildAnnouncement(
    client: NotifierClient,
    { username, twitch, instagram }: Registration,
    { avatarUrl, displayName }: TikTokProfile
): MessageCreateOptions {
    const links = [`[TikTok](https://www.tiktok.com/@${username}/live)`];
    if (twitch) links.push(`[Twitch](https://www.twitch.tv/${twitch})`);
    if (instagram) links.push(`[Instagram](https://www.instagram.com/${instagram}/live)`);
    const embed = new EmbedBuilder()
        .setTitle('🎵 Live Notification')
        .setColor(Colors.Purple)
        .setThumbnail(avatarUrl ?? null)
        .addFields({ name: `⏱️ ${displayName} is live!`, value: `Watch on ${LINK_LIST.format(links)} now!` })
        .setFooter({ text: `BongBot • ${client.version ?? 'dev build'}`, iconURL: client.user?.displayAvatarURL() })
        .setTimestamp();
    return { content: '@everyone', embeds: [embed], allowedMentions: { parse: ['everyone'] } };
}

interface WatcherOptions {
    client: NotifierClient;
    store: StreamerStore;
    findProfile: ProfileLookup;
    logger: NotifierLogger;
}
