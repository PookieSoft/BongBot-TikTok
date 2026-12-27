import { escapeMarkdown, MessageFlags, SlashCommandBuilder } from 'discord.js';
import { buildUsernameOption, readAccountName } from './shared/account_name.js';
import { buildCommand } from './shared/build_command.js';
import { checkMember } from './shared/permissions.js';
import type { LiveCommand } from '../live_notifications.js';
import type { StreamerStore } from '../providers/types.js';

export function createUnregisterCommand(store: StreamerStore): LiveCommand {
    return buildCommand(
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
        },
        MessageFlags.Ephemeral
    );
}
