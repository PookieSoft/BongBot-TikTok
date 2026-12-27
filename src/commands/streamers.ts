import { escapeMarkdown, InteractionContextType, SlashCommandBuilder } from 'discord.js';
import { buildError } from '@pookiesoft/bongbot-core';
import type { ChatInputCommandInteraction } from 'discord.js';
import type { LiveCommand } from '../live_notifications.js';
import type { StreamerStore } from '../providers/sqlite_streamer_store.js';

/** few enough to fit in an embed, even with the longest names */
const MAX_LISTED = 25;

const DATA = new SlashCommandBuilder()
    .setName('streamers')
    .setDescription('List the TikTok streamers announced in this server')
    .setContexts(InteractionContextType.Guild);

export function createStreamersCommand(store: StreamerStore): LiveCommand {
    return {
        data: DATA,
        async execute(interaction: ChatInputCommandInteraction<'cached'>) {
            try {
                const lines = store.listByGuild(interaction.guildId).map(({ username, channelId }) => {
                    return `[@${escapeMarkdown(username)}](https://www.tiktok.com/@${username}) in <#${channelId}>`;
                });
                if (!lines.length) return { content: 'No streamers are registered yet. Add one with `/register`.' };
                const hidden = lines.splice(MAX_LISTED).length;
                if (hidden) lines.push(`…and ${hidden} more`);
                return { embeds: [{ title: 'TikTok streamers', description: lines.join('\n') }] };
            } catch (error) {
                return buildError(interaction, error);
            }
        },
        fullDesc: DATA.toJSON() as LiveCommand['fullDesc'],
    };
}
