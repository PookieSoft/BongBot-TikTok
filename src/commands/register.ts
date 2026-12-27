import {
    escapeMarkdown,
    InteractionContextType,
    MessageFlags,
    PermissionFlagsBits,
    SlashCommandBuilder,
} from 'discord.js';
import { buildError } from '@pookiesoft/bongbot-core';
import { buildUsernameOption, readAccountName } from './shared/account_name.js';
import { checkMember } from './shared/permissions.js';
import type { ChatInputCommandInteraction } from 'discord.js';
import type { LiveCommand } from '../live_notifications.js';
import type { StreamerStore } from '../providers/sqlite_streamer_store.js';
import type { ProfileLookup } from '../providers/types.js';

const DATA = new SlashCommandBuilder()
    .setName('register')
    .setDescription('Announce in this channel when a TikTok streamer goes live')
    .setContexts(InteractionContextType.Guild)
    .addStringOption(buildUsernameOption)
    .addStringOption((option) => option.setName('twitch').setDescription('Their Twitch username, to add a link'))
    .addStringOption((option) => option.setName('instagram').setDescription('Their Instagram username, to add a link'));

export function createRegisterCommand(store: StreamerStore, findProfile: ProfileLookup): LiveCommand {
    return {
        data: DATA,
        msgFlag: MessageFlags.Ephemeral,
        async execute(interaction: ChatInputCommandInteraction<'cached'>) {
            try {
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
            } catch (error) {
                return buildError(interaction, error);
            }
        },
        fullDesc: DATA.toJSON() as LiveCommand['fullDesc'],
    };
}

function checkBot({ appPermissions, channel }: ChatInputCommandInteraction<'cached'>) {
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
