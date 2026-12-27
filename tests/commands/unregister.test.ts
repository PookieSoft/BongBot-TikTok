import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { openSqliteDatabase } from '@pookiesoft/bongbot-core';
import { InteractionContextType, MessageFlags } from 'discord.js';
import { createUnregisterCommand } from '../../src/commands/unregister.js';
import { SqliteStreamerStore } from '../../src/providers/sqlite_streamer_store.js';
import { buildInteraction, NICK } from '../utils/command_test_utils.js';
import type { LiveCommand } from '../../src/live_notifications.js';
import type { StreamerStore } from '../../src/providers/types.js';
import type { Setting } from '../utils/command_test_utils.js';

describe('/unregister', () => {
    let store: StreamerStore;
    let command: LiveCommand;

    beforeEach(() => {
        store = new SqliteStreamerStore(openSqliteDatabase(':memory:'));
        command = createUnregisterCommand(store);
    });

    afterEach(() => store.close());

    function run(options?: Record<string, string>, setting?: Setting) {
        return command.execute(buildInteraction(options, setting));
    }

    it('stops the announcements in this channel only', async () => {
        store.register(NICK);
        store.register({ ...NICK, channelId: 'c2' });
        const reply = await run({ username: '@Nick' });
        expect(reply).toEqual({ content: 'I will no longer announce @nick here.', allowedMentions: { parse: [] } });
        expect(store.listByGuild('g1')).toMatchObject([{ channelId: 'c2' }]);
    });

    it('says so if the streamer is not registered here', async () => {
        const reply = await run({ username: 'nick' });
        expect(reply).toMatchObject({
            isError: true,
            embeds: [{ description: '@nick is not registered in this channel.' }],
        });
    });

    it('refuses a member who may not mention everyone', async () => {
        store.register(NICK);
        const reply = await run({ username: 'nick' }, { member: [] });
        expect(reply).toMatchObject({
            isError: true,
            embeds: [{ description: 'You need permission to mention @everyone in this channel.' }],
        });
        expect(store.listUsernames()).toEqual(['nick']);
    });

    it('shows a name with Markdown characters as it is', async () => {
        store.register({ ...NICK, username: '_nick_' });
        const reply = await run({ username: '_nick_' });
        expect(reply.content).toContain('@\\_nick\\_');
    });

    it('is only offered in servers', () => {
        expect(command.data.toJSON().contexts).toEqual([InteractionContextType.Guild]);
    });

    it('only answers the member who used it', () => {
        expect(command.msgFlag).toBe(MessageFlags.Ephemeral);
    });
});
