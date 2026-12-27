import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PermissionsBitField } from 'discord.js';
import type { ChatInputCommandInteraction, Client } from 'discord.js';
import { StreamerStore } from '../src/streamer_store.js';
import { startLiveNotifications } from '../src/live_notifications.js';

const { mockOnShutdown, mockOpenDatabase } = vi.hoisted(() => ({ mockOnShutdown: vi.fn(), mockOpenDatabase: vi.fn() }));
vi.mock('@pookiesoft/bongbot-core', async (importOriginal) => ({
    ...(await importOriginal<object>()),
    onShutdown: mockOnShutdown,
    openSqliteDatabase: mockOpenDatabase,
}));
const { Caller, LOGGER, openSqliteDatabase } =
    await vi.importActual<typeof import('@pookiesoft/bongbot-core')>('@pookiesoft/bongbot-core');

const CHECK_INTERVAL_MS = 2 * 60_000;

describe('startLiveNotifications', () => {
    const findProfile = vi.fn();
    const send = vi.fn();
    const logger = { debug: vi.fn(), error: vi.fn() };
    const client = {
        user: null,
        channels: { fetch: async () => ({ isSendable: () => true, send }) },
    } as unknown as Client;

    beforeEach(() => {
        vi.resetAllMocks();
        vi.useFakeTimers();
        mockOpenDatabase.mockImplementation(openSqliteDatabase);
        findProfile.mockResolvedValue({ roomId: 'room1', displayName: 'Nick' });
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllEnvs();
    });

    it('announces a streamer who was registered with its command', async () => {
        const commands = startLiveNotifications(client, { databasePath: ':memory:', findProfile, logger });
        await commands.find(({ data }) => data.name === 'register')?.execute(buildInteraction());
        await vi.advanceTimersByTimeAsync(CHECK_INTERVAL_MS + 1_000);
        expect(send).toHaveBeenCalledOnce();
    });

    it('keeps the streamers and their last stream in TIKTOK_DATABASE_PATH after a restart', async () => {
        const folder = mkdtempSync(path.join(tmpdir(), 'tiktok-restart-'));
        vi.stubEnv('TIKTOK_DATABASE_PATH', path.join(folder, 'tiktok.db'));
        const [register] = startLiveNotifications(client, { findProfile, logger });
        await register.execute(buildInteraction());
        await vi.advanceTimersByTimeAsync(CHECK_INTERVAL_MS + 1_000);
        mockOnShutdown.mock.calls[0][1]();
        vi.setSystemTime(Date.now() + 60 * 60_000);
        const streamers = startLiveNotifications(client, { findProfile, logger })[2];
        await vi.advanceTimersByTimeAsync(CHECK_INTERVAL_MS + 1_000);
        expect(findProfile).toHaveBeenCalledTimes(3);
        expect(send).toHaveBeenCalledOnce();
        await expect(streamers.execute(buildInteraction())).resolves.toHaveProperty('embeds');
        mockOnShutdown.mock.calls[1][1]();
        rmSync(folder, { recursive: true });
    });

    it('keeps its database in the data folder by default', () => {
        vi.stubEnv('TIKTOK_DATABASE_PATH', '');
        mockOpenDatabase.mockReturnValue(openSqliteDatabase(':memory:'));
        startLiveNotifications(client, { findProfile, logger });
        expect(mockOpenDatabase).toHaveBeenCalledExactlyOnceWith('./data/tiktok.db');
    });

    it("reads TikTok and uses bongbot-core's logger by default", async () => {
        const get = vi.spyOn(Caller.prototype, 'get').mockRejectedValue(new Error('no network in tests'));
        const debug = vi.spyOn(LOGGER.default, 'debug');
        const database = openSqliteDatabase(':memory:');
        mockOpenDatabase.mockReturnValue(database);
        startLiveNotifications(client);
        new StreamerStore(database).register({
            username: 'nick',
            channelId: 'c1',
            guildId: 'g1',
            twitch: null,
            instagram: null,
        });
        await vi.advanceTimersByTimeAsync(CHECK_INTERVAL_MS + 1_000);
        expect(get).toHaveBeenCalledOnce();
        expect(debug).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('no network in tests'));
    });

    it('stops checking and closes its database when the bot stops', async () => {
        const commands = startLiveNotifications(client, { databasePath: ':memory:', findProfile, logger });
        expect(mockOnShutdown).toHaveBeenCalledOnce();
        mockOnShutdown.mock.calls[0][1]();
        await vi.advanceTimersByTimeAsync(CHECK_INTERVAL_MS + 1_000);
        expect(logger.error).not.toHaveBeenCalled();
        await expect(commands[2].execute(buildInteraction())).resolves.toMatchObject({
            embeds: [{ description: 'database is not open' }],
        });
    });
});

function buildInteraction() {
    return {
        channelId: 'c1',
        guildId: 'g1',
        channel: { isThread: () => false },
        memberPermissions: new PermissionsBitField(PermissionsBitField.All),
        appPermissions: new PermissionsBitField(PermissionsBitField.All),
        options: { getString: (option: string) => (option === 'username' ? 'nick' : null) },
    } as unknown as ChatInputCommandInteraction;
}
