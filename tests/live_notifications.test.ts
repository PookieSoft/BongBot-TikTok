import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { PermissionsBitField } from 'discord.js';
import type { ChatInputCommandInteraction, Client } from 'discord.js';
import { startLiveNotifications } from '../src/live_notifications.js';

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
        findProfile.mockResolvedValue({ roomId: 'room1', displayName: 'Nick' });
    });

    afterEach(() => vi.useRealTimers());

    it('announces a streamer who was registered with its command', async () => {
        const commands = startLiveNotifications(client, { databasePath: ':memory:', findProfile, logger });
        await commands.find(({ data }) => data.name === 'register')?.execute(buildInteraction());
        await vi.advanceTimersByTimeAsync(CHECK_INTERVAL_MS + 1_000);
        expect(send).toHaveBeenCalledOnce();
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
