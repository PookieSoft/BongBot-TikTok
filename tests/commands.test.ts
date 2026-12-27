import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { openSqliteDatabase } from '@pookiesoft/bongbot-core';
import { InteractionContextType, MessageFlags, PermissionFlagsBits, PermissionsBitField } from 'discord.js';
import type { APIEmbed, ChatInputCommandInteraction } from 'discord.js';
import { createCommands } from '../src/commands.js';
import { SqliteStreamerStore } from '../src/providers/sqlite_streamer_store.js';
import type { StreamerStore } from '../src/providers/types.js';

const { ViewChannel, SendMessages, SendMessagesInThreads, EmbedLinks, MentionEveryone } = PermissionFlagsBits;
const BOT_PERMISSIONS = [ViewChannel, SendMessages, EmbedLinks, MentionEveryone];

const NICK = { username: 'nick', channelId: 'c1', guildId: 'g1', twitch: null, instagram: null };

describe('commands', () => {
    const findProfile = vi.fn();
    let store: StreamerStore;

    beforeEach(() => {
        vi.resetAllMocks();
        findProfile.mockResolvedValue({ displayName: 'Nick Name' });
        store = new SqliteStreamerStore(openSqliteDatabase(':memory:'));
    });

    afterEach(() => store.close());

    function run(
        name: string,
        options: Record<string, string> = {},
        { member = [MentionEveryone], bot = BOT_PERMISSIONS, isThread = false }: Setting = {}
    ) {
        const interaction = {
            commandName: name,
            channelId: 'c1',
            guildId: 'g1',
            channel: { isThread: () => isThread },
            memberPermissions: new PermissionsBitField(member),
            appPermissions: new PermissionsBitField(bot),
            options: { getString: (option: string) => options[option] ?? null },
        } as unknown as ChatInputCommandInteraction;
        const command = createCommands(store, findProfile).find(({ data }) => data.name === name);
        return command!.execute(interaction);
    }

    it('/register keeps a streamer for the channel it is used in', async () => {
        await run('register', { username: 'nick' });
        expect(store.listByGuild('g1')).toMatchObject([{ username: 'nick', channelId: 'c1' }]);
    });

    it('/register adds links to the other accounts', async () => {
        await run('register', { username: 'nick', twitch: 'nick_tv', instagram: 'nick.pics' });
        expect(store.listByGuild('g1')).toMatchObject([{ twitch: 'nick_tv', instagram: 'nick.pics' }]);
    });

    it('/register tidies the names', async () => {
        await run('register', { username: ' @Nick.1 ', twitch: '@Nick_TV', instagram: ' Nick.pics' });
        expect(store.listByGuild('g1')).toMatchObject([
            { username: 'nick.1', twitch: 'nick_tv', instagram: 'nick.pics' },
        ]);
    });

    it('/register refuses a text that cannot be an account name', async () => {
        const reply = await run('register', { username: 'nick', twitch: 'nick) [x](https://example.com' });
        expect(reply).toMatchObject({
            isError: true,
            embeds: [{ description: 'The twitch option is not a valid account name.' }],
        });
        expect(store.listUsernames()).toEqual([]);
    });

    it('/register refuses an account that TikTok does not know', async () => {
        findProfile.mockRejectedValue(new Error('TikTok returned no profile for @nick'));
        const reply = await run('register', { username: 'nick' });
        expect(reply).toMatchObject({
            isError: true,
            embeds: [{ description: 'TikTok returned no profile for @nick' }],
        });
        expect(store.listUsernames()).toEqual([]);
    });

    it('/register says what will happen, without mentioning anyone', async () => {
        const reply = await run('register', { username: 'nick' });
        expect(reply).toEqual({
            content: 'When **Nick Name** goes live on TikTok, I will announce it here.',
            allowedMentions: { parse: [] },
        });
    });

    it('/register refuses a member who may not mention everyone', async () => {
        const reply = await run('register', { username: 'nick' }, { member: [] });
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
    ])('/register names the %s permission if the bot lacks it', async (name, permission) => {
        const bot = BOT_PERMISSIONS.filter((other) => other !== permission);
        const reply = await run('register', { username: 'nick' }, { bot });
        expect(reply).toMatchObject({
            isError: true,
            embeds: [{ description: `In this channel, I still need these permissions: ${name}` }],
        });
        expect(store.listUsernames()).toEqual([]);
    });

    it('/register needs another permission to send messages in a thread', async () => {
        const bot = [ViewChannel, SendMessagesInThreads, EmbedLinks, MentionEveryone];
        await run('register', { username: 'nick' }, { bot, isThread: true });
        expect(store.listUsernames()).toEqual(['nick']);
    });

    it('/unregister stops the announcements in this channel only', async () => {
        store.register(NICK);
        store.register({ ...NICK, channelId: 'c2' });
        const reply = await run('unregister', { username: '@Nick' });
        expect(reply).toEqual({ content: 'I will no longer announce @nick here.', allowedMentions: { parse: [] } });
        expect(store.listByGuild('g1')).toMatchObject([{ channelId: 'c2' }]);
    });

    it('/unregister says so if the streamer is not registered here', async () => {
        const reply = await run('unregister', { username: 'nick' });
        expect(reply).toMatchObject({
            isError: true,
            embeds: [{ description: '@nick is not registered in this channel.' }],
        });
    });

    it('/unregister refuses a member who may not mention everyone', async () => {
        store.register(NICK);
        const reply = await run('unregister', { username: 'nick' }, { member: [] });
        expect(reply).toMatchObject({
            isError: true,
            embeds: [{ description: 'You need permission to mention @everyone in this channel.' }],
        });
        expect(store.listUsernames()).toEqual(['nick']);
    });

    it('/streamers lists the streamers of this server to anyone', async () => {
        store.register(NICK);
        store.register({ ...NICK, username: 'zoe_a_', channelId: 'c2' });
        store.register({ ...NICK, username: 'other', guildId: 'g2' });
        const reply = await run('streamers', {}, { member: [] });
        expect(reply.embeds).toMatchObject([
            {
                description:
                    '[@nick](https://www.tiktok.com/@nick) in <#c1>\n[@zoe\\_a\\_](https://www.tiktok.com/@zoe_a_) in <#c2>',
            },
        ]);
    });

    it('/streamers explains how to begin if there are none', async () => {
        const reply = await run('streamers');
        expect(reply).toEqual({ content: 'No streamers are registered yet. Add one with `/register`.' });
    });

    it('/streamers fits a long list in one message', async () => {
        const longName = 'a_'.repeat(14);
        for (let number = 10; number < 60; number++) store.register({ ...NICK, username: `${longName}${number}` });
        const [embed] = (await run('streamers')).embeds as APIEmbed[];
        expect(embed.description!.length).toBeLessThanOrEqual(4_096);
        expect(embed.description).toMatch(/\n…and 25 more$/);
    });

    it('are only offered in servers', () => {
        const contexts = createCommands(store, findProfile).map(({ data }) => data.toJSON().contexts);
        expect(contexts).toEqual(Array(3).fill([InteractionContextType.Guild]));
    });

    it("explain their options in BongBot's /help", () => {
        const [register] = createCommands(store, findProfile);
        expect(register.fullDesc).toMatchObject({
            description: 'Announce in this channel when a TikTok streamer goes live',
            options: [
                { name: 'username', description: 'Their TikTok username' },
                { name: 'twitch', description: 'Their Twitch username, to add a link' },
                { name: 'instagram', description: 'Their Instagram username, to add a link' },
            ],
        });
    });

    it('/register shows a name with Markdown characters as it is', async () => {
        findProfile.mockResolvedValue({ displayName: '*Nick*' });
        const reply = await run('register', { username: 'nick' });
        expect(reply.content).toContain('**\\*Nick\\***');
    });

    it('/unregister shows a name with Markdown characters as it is', async () => {
        store.register({ ...NICK, username: '_nick_' });
        const reply = await run('unregister', { username: '_nick_' });
        expect(reply.content).toContain('@\\_nick\\_');
    });

    it('/register refuses an account that does not exist', async () => {
        findProfile.mockResolvedValue(undefined);
        const reply = await run('register', { username: 'nick' });
        expect(reply).toMatchObject({ isError: true, embeds: [{ description: 'TikTok has no account named @nick.' }] });
        expect(store.listUsernames()).toEqual([]);
    });

    it('/register forgets that an account was missing before', async () => {
        store.recordMissing('nick');
        await run('register', { username: 'nick' });
        expect(store.recordMissing('nick')).toBe(1);
    });

    it.each(['register', 'unregister'])('/%s only answers the member who used it', (name) => {
        const command = createCommands(store, findProfile).find(({ data }) => data.name === name);
        expect(command?.msgFlag).toBe(MessageFlags.Ephemeral);
    });
});

interface Setting {
    member?: bigint[];
    bot?: bigint[];
    isThread?: boolean;
}
