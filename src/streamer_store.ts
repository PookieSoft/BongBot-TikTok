import type { SqliteDatabase } from '@pookiesoft/bongbot-core';

/** Remembers which streamer is announced in which channel. */
export class StreamerStore {
    constructor(private readonly database: SqliteDatabase) {
        database.exec(`
            CREATE TABLE IF NOT EXISTS registrations (
                username TEXT NOT NULL,
                channelId TEXT NOT NULL,
                guildId TEXT NOT NULL,
                twitch TEXT,
                instagram TEXT,
                PRIMARY KEY (username, channelId)
            )
        `);
    }

    register({ username, channelId, guildId, twitch, instagram }: Streamer): void {
        this.database
            .prepare(
                `INSERT INTO registrations (username, channelId, guildId, twitch, instagram) VALUES (?, ?, ?, ?, ?)
                ON CONFLICT DO UPDATE SET twitch = excluded.twitch, instagram = excluded.instagram`
            )
            .run(username, channelId, guildId, twitch, instagram);
    }

    /** Returns whether the streamer was registered there. */
    unregister(username: string, channelId: string): boolean {
        const deleted = this.database
            .prepare('DELETE FROM registrations WHERE username = ? AND channelId = ? RETURNING username')
            .get(username, channelId);
        return deleted !== undefined;
    }

    listUsernames(): string[] {
        const rows = this.database.prepare('SELECT DISTINCT username FROM registrations ORDER BY username').all();
        return (rows as Streamer[]).map(({ username }) => username);
    }

    listByGuild(guildId: string): Streamer[] {
        return this.list('guildId', guildId);
    }

    listByUsername(username: string): Streamer[] {
        return this.list('username', username);
    }

    recordLive(_username: string, _roomId: string, _time: number): void {}

    private list(column: 'guildId' | 'username', value: string): Streamer[] {
        return this.database.prepare(`SELECT * FROM registrations WHERE ${column} = ?`).all(value) as Streamer[];
    }
}

export interface Streamer {
    /** the TikTok account to watch, without the @ */
    username: string;
    channelId: string;
    guildId: string;
    twitch: string | null;
    instagram: string | null;
}
