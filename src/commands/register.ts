import { escapeMarkdown, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { buildCommand, buildUsernameOption, checkMember, readAccountName } from './shared/live_command.js';
import type { LiveCommand } from '../live_notifications.js';
import type { ProfileLookup, StreamerStore } from '../providers/types.js';
import type { GuildInteraction } from './shared/live_command.js';

export function createRegisterCommand(store: StreamerStore, findProfile: ProfileLookup): LiveCommand {
    return buildCommand(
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
        },
        MessageFlags.Ephemeral
    );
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
