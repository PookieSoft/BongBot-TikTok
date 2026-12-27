const HOUR = /^([01]?\d|2[0-3])$/;

/** Returns nothing if TIKTOK_USERNAME is not set, which turns notifications off. */
export function readSettings(env: NodeJS.ProcessEnv = process.env): LiveSettings | undefined {
    const username = env.TIKTOK_USERNAME;
    if (!username) return;
    const displayName = env.LIVE_DISPLAY_NAME;
    if (!displayName) throw new Error('LIVE_DISPLAY_NAME is required when TIKTOK_USERNAME is set');
    const channelIds = (env.TIKTOK_LIVE_CHANNEL_IDS ?? '')
        .split(',')
        .map((id) => id.trim())
        .filter((id) => id);
    if (!channelIds.length) throw new Error('TIKTOK_LIVE_CHANNEL_IDS is required when TIKTOK_USERNAME is set');
    const startHour = readHour('LIVE_START_TIME', env.LIVE_START_TIME || '15');
    const endHour = readHour('LIVE_END_TIME', env.LIVE_END_TIME || '18');
    if (startHour > endHour) throw new Error('LIVE_START_TIME must not be after LIVE_END_TIME');
    const links = [{ name: 'TikTok', url: `https://www.tiktok.com/@${username}/live` }];
    if (env.TWITCH_STREAM && !env.TWITCH_USERNAME) {
        throw new Error('TWITCH_USERNAME is required when TWITCH_STREAM is set');
    }
    if (env.INSTA_STREAM && !env.INSTA_USERNAME) {
        throw new Error('INSTA_USERNAME is required when INSTA_STREAM is set');
    }
    if (env.TWITCH_STREAM) links.push({ name: 'Twitch', url: `https://www.twitch.tv/${env.TWITCH_USERNAME}` });
    if (env.INSTA_STREAM) {
        links.push({ name: 'Instagram', url: `https://www.instagram.com/${env.INSTA_USERNAME}/live` });
    }
    return { username, displayName, channelIds, startHour, endHour, links };
}

function readHour(name: string, value: string): number {
    if (!HOUR.test(value)) throw new Error(`${name} must be an hour from 0 to 23, but is "${value}"`);
    return Number(value);
}

export interface LiveSettings {
    /** the TikTok account to watch, without the @ */
    username: string;
    displayName: string;
    channelIds: string[];
    /** first hour of the day to check, in the process's time zone */
    startHour: number;
    /** last hour of the day to check, up to its last minute */
    endHour: number;
    links: { name: string; url: string }[];
}
