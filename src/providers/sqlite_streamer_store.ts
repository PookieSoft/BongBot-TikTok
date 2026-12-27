import type { SqliteDatabase } from '@pookiesoft/bongbot-core';
import type { Registration, Streamer, StreamerStore } from './types.js';

export class SqliteStreamerStore implements StreamerStore {
    private closed = false;

    constructor(private readonly database: SqliteDatabase) {
        database.exec(`
            CREATE TABLE IF NOT EXISTS registrations (
                username TEXT NOT NULL,
                channelId TEXT NOT NULL,
                guildId TEXT NOT NULL,
                twitch TEXT,
                instagram TEXT,
                roomId TEXT,
                lastLiveAt INTEGER NOT NULL DEFAULT 0,
                PRIMARY KEY (username, channelId)
            );
            CREATE TABLE IF NOT EXISTS missing (username TEXT PRIMARY KEY, count INTEGER NOT NULL)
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

    unregister(username: string, channelId: string): boolean {
        const deleted = this.database
            .prepare('DELETE FROM registrations WHERE username = ? AND channelId = ? RETURNING username')
            .get(username, channelId);
        return deleted !== undefined;
    }

    listUsernames(): string[] {
        const rows = this.database.prepare('SELECT DISTINCT username FROM registrations ORDER BY username').all();
        return (rows as Registration[]).map(({ username }) => username);
    }

    listByGuild(guildId: string): Registration[] {
        return this.list('guildId', guildId);
    }

    listByUsername(username: string): Registration[] {
        return this.list('username', username);
    }

    recordLive(username: string, roomId: string, time: number): void {
        this.database
            .prepare('UPDATE registrations SET roomId = ?, lastLiveAt = ? WHERE username = ?')
            .run(roomId, time, username);
    }

    recordMissing(username: string): number {
        const row = this.database
            .prepare(
                `INSERT INTO missing (username, count) VALUES (?, 1)
                ON CONFLICT DO UPDATE SET count = count + 1 RETURNING count`
            )
            .get(username) as { count: number };
        return row.count;
    }

    clearMissing(username: string): void {
        this.database.prepare('DELETE FROM missing WHERE username = ?').run(username);
    }

    close(): void {
        if (this.closed) return;
        this.closed = true;
        this.database.close();
    }

    private list(column: 'guildId' | 'username', value: string): Registration[] {
        return this.database.prepare(`SELECT * FROM registrations WHERE ${column} = ?`).all(value) as Registration[];
    }
}
