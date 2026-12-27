import { escapeMarkdown, SlashCommandBuilder } from 'discord.js';
import { buildCommand } from './shared/build_command.js';
import type { LiveCommand } from '../live_notifications.js';
import type { StreamerStore } from '../providers/types.js';

/** few enough to fit in an embed, even with the longest names */
const MAX_LISTED = 25;

export function createStreamersCommand(store: StreamerStore): LiveCommand {
    return buildCommand(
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
    );
}
