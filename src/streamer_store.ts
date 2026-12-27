import type { SqliteDatabase } from '@pookiesoft/bongbot-core';

/** Remembers which streamer is announced in which channel. */
export class StreamerStore {
    constructor(private readonly database: SqliteDatabase) {}

    register(_streamer: Streamer): void {}

    listByUsername(_username: string): Streamer[] {
        return [];
    }
}

export interface Streamer {
    /** the TikTok account to watch, without the @ */
    username: string;
    channelId: string;
}
