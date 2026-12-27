import type { SqliteDatabase } from '@pookiesoft/bongbot-core';

/** Remembers which streamer is announced in which channel. */
export class StreamerStore {
    constructor(private readonly database: SqliteDatabase) {
        database.exec('CREATE TABLE IF NOT EXISTS registrations (username TEXT NOT NULL, channelId TEXT NOT NULL)');
    }

    register({ username, channelId }: Streamer): void {
        this.database.prepare('INSERT INTO registrations (username, channelId) VALUES (?, ?)').run(username, channelId);
    }

    listByUsername(username: string): Streamer[] {
        return this.database.prepare('SELECT * FROM registrations WHERE username = ?').all(username) as Streamer[];
    }
}

export interface Streamer {
    /** the TikTok account to watch, without the @ */
    username: string;
    channelId: string;
}
