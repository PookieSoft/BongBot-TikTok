const HOUR = /^([01]?\d|2[0-3])$/;

/** Returns nothing if TIKTOK_USERNAME is not set, which turns notifications off. */
export function readSettings(env: NodeJS.ProcessEnv = process.env): LiveSettings | undefined {
    const username = env.TIKTOK_USERNAME;
    if (!username) return;
    const displayName = readRequired(env, 'LIVE_DISPLAY_NAME', 'TIKTOK_USERNAME');
    const channelIds = readRequired(env, 'TIKTOK_LIVE_CHANNEL_IDS', 'TIKTOK_USERNAME').match(/[^\s,]+/g);
    if (!channelIds) throw new Error('TIKTOK_LIVE_CHANNEL_IDS has no channel IDs');
    const startHour = readHour('LIVE_START_TIME', env.LIVE_START_TIME || '15');
    const endHour = readHour('LIVE_END_TIME', env.LIVE_END_TIME || '18');
    if (startHour > endHour) throw new Error('LIVE_START_TIME must not be after LIVE_END_TIME');
    const links = [{ name: 'TikTok', url: `https://www.tiktok.com/@${username}/live` }];
    if (env.TWITCH_STREAM) {
        const twitchName = readRequired(env, 'TWITCH_USERNAME', 'TWITCH_STREAM');
        links.push({ name: 'Twitch', url: `https://www.twitch.tv/${twitchName}` });
    }
    if (env.INSTA_STREAM) {
        const instaName = readRequired(env, 'INSTA_USERNAME', 'INSTA_STREAM');
        links.push({ name: 'Instagram', url: `https://www.instagram.com/${instaName}/live` });
    }
    return { username, displayName, channelIds, startHour, endHour, links };
}

function readRequired(env: NodeJS.ProcessEnv, name: string, requiredBy: string): string {
    const value = env[name];
    if (!value) throw new Error(`${name} is required when ${requiredBy} is set`);
    return value;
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
