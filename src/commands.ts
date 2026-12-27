import { SlashCommandBuilder } from 'discord.js';
import type { BaseMessageOptions, ChatInputCommandInteraction, SlashCommandOptionsOnlyBuilder } from 'discord.js';
import type { StreamerStore } from './streamer_store.js';

export function createCommands(_store: StreamerStore): LiveCommand[] {
    return [
        {
            data: new SlashCommandBuilder().setName('register').setDescription('Announce a TikTok streamer'),
            execute: async () => ({}),
        },
    ];
}

/** The command shape that bongbot-core registers. */
export interface LiveCommand {
    data: SlashCommandOptionsOnlyBuilder;
    execute(interaction: ChatInputCommandInteraction): Promise<BaseMessageOptions>;
}
