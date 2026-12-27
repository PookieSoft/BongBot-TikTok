import {
    escapeMarkdown,
    InteractionContextType,
    MessageFlags,
    PermissionFlagsBits,
    SlashCommandBuilder,
} from 'discord.js';
import { buildError } from '@pookiesoft/bongbot-core';
import type {
    BaseMessageOptions,
    ChatInputCommandInteraction,
    SlashCommandOptionsOnlyBuilder,
    SlashCommandStringOption,
} from 'discord.js';
import type { LiveCommand } from './live_notifications.js';
import type { StreamerStore } from './streamer_store.js';
import type { ProfileLookup } from './tiktok_profile.js';

const ACCOUNT_NAME = /^[\w.]{1,30}$/;
/** few enough to fit in an embed, even with the longest names */
const MAX_LISTED = 25;

export function createCommands(store: StreamerStore, findProfile: ProfileLookup): LiveCommand[] {
    return [
        {
            ...buildCommand(
                new SlashCommandBuilder()
                    .setName('register')
                    .setDescription('Announce in this channel when a TikTok streamer goes live')
                    .addStringOption(buildUsernameOption)
                    .addStringOption((option) =>
                        option.setName('twitch').setDescription('Their Twitch username, to add a link')
                    )
                    .addStringOption((option) =>
                        option.setName('instagram').setDescription('Their Instagram username, to add a link')
                    ),
                async (interaction) => {
                    checkMember(interaction);
                    checkBot(interaction);
                    const { channelId, guildId } = interaction;
                    const username = readAccountName(interaction, 'username')!;
                    const twitch = readAccountName(interaction, 'twitch');
                    const instagram = readAccountName(interaction, 'instagram');
                    const profile = await findProfile(username);
                    if (!profile) throw new Error(`TikTok has no account named @${username}.`);
                    store.clearMissing(username);
                    store.register({ username, channelId, guildId, twitch, instagram });
                    return {
                        content: `When **${escapeMarkdown(profile.displayName)}** goes live on TikTok, I will announce it here.`,
                        allowedMentions: { parse: [] },
                    };
                }
            ),
            msgFlag: MessageFlags.Ephemeral,
        },
        {
            ...buildCommand(
                new SlashCommandBuilder()
                    .setName('unregister')
                    .setDescription('Stop announcing a TikTok streamer in this channel')
                    .addStringOption(buildUsernameOption),
                async (interaction) => {
                    checkMember(interaction);
                    const username = readAccountName(interaction, 'username')!;
                    if (!store.unregister(username, interaction.channelId)) {
                        throw new Error(`@${username} is not registered in this channel.`);
                    }
                    return {
                        content: `I will no longer announce @${escapeMarkdown(username)} here.`,
                        allowedMentions: { parse: [] },
                    };
                }
            ),
            msgFlag: MessageFlags.Ephemeral,
        },
        buildCommand(
            new SlashCommandBuilder()
                .setName('streamers')
                .setDescription('List the TikTok streamers announced in this server'),
            async ({ guildId }) => {
                const lines = store.listByGuild(guildId).map(({ username, channelId }) => {
                    return `[@${escapeMarkdown(username)}](https://www.tiktok.com/@${username}) in <#${channelId}>`;
                });
                if (!lines.length) return { content: 'No streamers are registered yet. Add one with `/register`.' };
                const hidden = lines.splice(MAX_LISTED).length;
                if (hidden) lines.push(`…and ${hidden} more`);
                return { embeds: [{ title: 'TikTok streamers', description: lines.join('\n') }] };
            }
        ),
    ];
}

function buildCommand(
    data: SlashCommandOptionsOnlyBuilder,
    handle: (interaction: GuildInteraction) => Promise<BaseMessageOptions>
): LiveCommand {
    return {
        data: data.setContexts(InteractionContextType.Guild),
        async execute(interaction: GuildInteraction) {
            try {
                return await handle(interaction);
            } catch (error) {
                return buildError(interaction, error);
            }
        },
        fullDesc: data.toJSON() as LiveCommand['fullDesc'],
    };
}

function buildUsernameOption(option: SlashCommandStringOption) {
    return option.setName('username').setDescription('Their TikTok username').setRequired(true);
}

/** Each announcement mentions everyone, so only members who may do that themselves can manage them. */
function checkMember({ memberPermissions }: GuildInteraction) {
    if (memberPermissions.has(PermissionFlagsBits.MentionEveryone)) return;
    throw new Error('You need permission to mention @everyone in this channel.');
}

function checkBot({ appPermissions, channel }: GuildInteraction) {
    const missing = appPermissions.missing([
        PermissionFlagsBits.ViewChannel,
        channel?.isThread() ? PermissionFlagsBits.SendMessagesInThreads : PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.EmbedLinks,
        PermissionFlagsBits.MentionEveryone,
    ]);
    if (!missing.length) return;
    const names = missing.map((name) => name.replace(/\B[A-Z]/g, ' $&'));
    throw new Error(`In this channel, I still need these permissions: ${names.join(', ')}`);
}

function readAccountName({ options }: GuildInteraction, option: string): string | null {
    const value = options.getString(option);
    if (value === null) return null;
    const name = value.trim().replace(/^@/, '').toLowerCase();
    if (!ACCOUNT_NAME.test(name)) throw new Error(`The ${option} option is not a valid account name.`);
    return name;
}

/** the commands are only offered in servers */
type GuildInteraction = ChatInputCommandInteraction<'cached'>;
