export interface Streamer {
    /** the TikTok account to watch, without the @ */
    username: string;
    channelId: string;
    guildId: string;
    twitch: string | null;
    instagram: string | null;
}

export interface Registration extends Streamer {
    /** the last stream that was seen */
    roomId: string | null;
    /** when they were last seen live, in milliseconds; 0 if never */
    lastLiveAt: number;
}

/** Gives nothing if the account does not exist, and throws if TikTok cannot tell. */
export type ProfileLookup = (username: string) => Promise<TikTokProfile | undefined>;

export interface TikTokProfile {
    /** the stream's ID; missing while the user is offline */
    roomId?: string;
    displayName: string;
    avatarUrl?: string;
}
