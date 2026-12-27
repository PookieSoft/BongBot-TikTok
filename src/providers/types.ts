/** Remembers which streamer is announced in which channel, and their last stream. */
export interface StreamerStore {
    /** Registering again only changes the links. */
    register(streamer: Streamer): void;
    /** Returns whether the streamer was registered there. */
    unregister(username: string, channelId: string): boolean;
    listUsernames(): string[];
    listByGuild(guildId: string): Registration[];
    listByUsername(username: string): Registration[];
    recordLive(username: string, roomId: string, time: number): void;
    /** Returns how often the account was missing in a row. */
    recordMissing(username: string): number;
    clearMissing(username: string): void;
    /** safe to call repeatedly */
    close(): void;
}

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
