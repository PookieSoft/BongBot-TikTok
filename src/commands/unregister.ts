import { escapeMarkdown, InteractionContextType, MessageFlags, SlashCommandBuilder } from 'discord.js';
import { buildError } from '@pookiesoft/bongbot-core';
import { buildUsernameOption, readAccountName } from './shared/account_name.js';
import { checkMember } from './shared/permissions.js';
import type { ChatInputCommandInteraction } from 'discord.js';
import type { LiveCommand } from '../live_notifications.js';
import type { StreamerStore } from '../providers/sqlite_streamer_store.js';

const DATA = new SlashCommandBuilder()
    .setName('unregister')
    .setDescription('Stop announcing a TikTok streamer in this channel')
    .setContexts(InteractionContextType.Guild)
    .addStringOption(buildUsernameOption);

export function createUnregisterCommand(store: StreamerStore): LiveCommand {
    return {
        data: DATA,
        msgFlag: MessageFlags.Ephemeral,
        async execute(interaction: ChatInputCommandInteraction<'cached'>) {
            try {
                checkMember(interaction);
                const username = readAccountName(interaction, 'username')!;
                if (!store.unregister(username, interaction.channelId)) {
                    throw new Error(`@${username} is not registered in this channel.`);
                }
                return {
                    content: `I will no longer announce @${escapeMarkdown(username)} here.`,
                    allowedMentions: { parse: [] },
                };
            } catch (error) {
                return buildError(interaction, error);
            }
        },
        fullDesc: DATA.toJSON() as LiveCommand['fullDesc'],
    };
}
