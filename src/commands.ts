import { SlashCommandBuilder } from 'discord.js';
import type { BaseMessageOptions, ChatInputCommandInteraction, SlashCommandOptionsOnlyBuilder } from 'discord.js';
import type { StreamerStore } from './streamer_store.js';

export function createCommands(store: StreamerStore): LiveCommand[] {
    return [
        {
            data: new SlashCommandBuilder()
                .setName('register')
                .setDescription('Announce in this channel when a TikTok streamer goes live')
                .addStringOption((option) =>
                    option.setName('username').setDescription('Their TikTok username').setRequired(true)
                ),
            async execute({ options, channelId, guildId }: GuildInteraction) {
                const username = options.getString('username', true);
                store.register({ username, channelId, guildId, twitch: null, instagram: null });
                return {};
            },
        },
    ];
}

/** The command shape that bongbot-core registers. */
export interface LiveCommand {
    data: SlashCommandOptionsOnlyBuilder;
    execute(interaction: ChatInputCommandInteraction): Promise<BaseMessageOptions>;
}

/** the commands are only offered in servers */
type GuildInteraction = ChatInputCommandInteraction<'cached'>;
