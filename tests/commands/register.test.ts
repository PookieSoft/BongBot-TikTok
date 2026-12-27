import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { openSqliteDatabase } from '@pookiesoft/bongbot-core';
import { InteractionContextType, MessageFlags, PermissionFlagsBits } from 'discord.js';
import { createRegisterCommand } from '../../src/commands/register.js';
import { SqliteStreamerStore } from '../../src/providers/sqlite_streamer_store.js';
import { buildInteraction, BOT_PERMISSIONS } from '../utils/command_test_utils.js';
import type { LiveCommand } from '../../src/live_notifications.js';
import type { StreamerStore } from '../../src/providers/types.js';
import type { Setting } from '../utils/command_test_utils.js';

const { ViewChannel, SendMessages, SendMessagesInThreads, EmbedLinks, MentionEveryone } = PermissionFlagsBits;

describe('/register', () => {
    const findProfile = vi.fn();
    let store: StreamerStore;
    let command: LiveCommand;

    beforeEach(() => {
        vi.resetAllMocks();
        findProfile.mockResolvedValue({ displayName: 'Nick Name' });
        store = new SqliteStreamerStore(openSqliteDatabase(':memory:'));
        command = createRegisterCommand(store, findProfile);
    });

    afterEach(() => store.close());

    function run(options?: Record<string, string>, setting?: Setting) {
        return command.execute(buildInteraction(options, setting));
    }

    it('keeps a streamer for the channel it is used in', async () => {
        await run({ username: 'nick' });
        expect(store.listByGuild('g1')).toMatchObject([{ username: 'nick', channelId: 'c1' }]);
    });

    it('adds links to the other accounts', async () => {
        await run({ username: 'nick', twitch: 'nick_tv', instagram: 'nick.pics' });
        expect(store.listByGuild('g1')).toMatchObject([{ twitch: 'nick_tv', instagram: 'nick.pics' }]);
    });

    it('tidies the names', async () => {
        await run({ username: ' @Nick.1 ', twitch: '@Nick_TV', instagram: ' Nick.pics' });
        expect(store.listByGuild('g1')).toMatchObject([
            { username: 'nick.1', twitch: 'nick_tv', instagram: 'nick.pics' },
        ]);
    });

    it('refuses a text that cannot be an account name', async () => {
        const reply = await run({ username: 'nick', twitch: 'nick) [x](https://example.com' });
        expect(reply).toMatchObject({
            isError: true,
            embeds: [{ description: 'The twitch option is not a valid account name.' }],
        });
        expect(store.listUsernames()).toEqual([]);
    });

    it('refuses an account that TikTok does not know', async () => {
        findProfile.mockRejectedValue(new Error('TikTok returned no profile for @nick'));
        const reply = await run({ username: 'nick' });
        expect(reply).toMatchObject({
            isError: true,
            embeds: [{ description: 'TikTok returned no profile for @nick' }],
        });
        expect(store.listUsernames()).toEqual([]);
    });

    it('says what will happen, without mentioning anyone', async () => {
        const reply = await run({ username: 'nick' });
        expect(reply).toEqual({
            content: 'When **Nick Name** goes live on TikTok, I will announce it here.',
            allowedMentions: { parse: [] },
        });
    });

    it('refuses a member who may not mention everyone', async () => {
        const reply = await run({ username: 'nick' }, { member: [] });
        expect(reply).toMatchObject({
            isError: true,
            embeds: [{ description: 'You need permission to mention @everyone in this channel.' }],
        });
        expect(store.listUsernames()).toEqual([]);
    });

    it.each([
        ['View Channel', ViewChannel],
        ['Send Messages', SendMessages],
        ['Embed Links', EmbedLinks],
        ['Mention Everyone', MentionEveryone],
    ])('names the %s permission if the bot lacks it', async (name, permission) => {
        const bot = BOT_PERMISSIONS.filter((other) => other !== permission);
        const reply = await run({ username: 'nick' }, { bot });
        expect(reply).toMatchObject({
            isError: true,
            embeds: [{ description: `In this channel, I still need these permissions: ${name}` }],
        });
        expect(store.listUsernames()).toEqual([]);
    });

    it('needs another permission to send messages in a thread', async () => {
        const bot = [ViewChannel, SendMessagesInThreads, EmbedLinks, MentionEveryone];
        await run({ username: 'nick' }, { bot, isThread: true });
        expect(store.listUsernames()).toEqual(['nick']);
    });

    it('shows a name with Markdown characters as it is', async () => {
        findProfile.mockResolvedValue({ displayName: '*Nick*' });
        const reply = await run({ username: 'nick' });
        expect(reply.content).toContain('**\\*Nick\\***');
    });

    it('refuses an account that does not exist', async () => {
        findProfile.mockResolvedValue(undefined);
        const reply = await run({ username: 'nick' });
        expect(reply).toMatchObject({ isError: true, embeds: [{ description: 'TikTok has no account named @nick.' }] });
        expect(store.listUsernames()).toEqual([]);
    });

    it('forgets that an account was missing before', async () => {
        store.recordMissing('nick');
        await run({ username: 'nick' });
        expect(store.recordMissing('nick')).toBe(1);
    });

    it('is only offered in servers', () => {
        expect(command.data.toJSON().contexts).toEqual([InteractionContextType.Guild]);
    });

    it('only answers the member who used it', () => {
        expect(command.msgFlag).toBe(MessageFlags.Ephemeral);
    });

    it("explains its options in BongBot's /help", () => {
        expect(command.fullDesc).toMatchObject({
            description: 'Announce in this channel when a TikTok streamer goes live',
            options: [
                { name: 'username', description: 'Their TikTok username' },
                { name: 'twitch', description: 'Their Twitch username, to add a link' },
                { name: 'instagram', description: 'Their Instagram username, to add a link' },
            ],
        });
    });
});
