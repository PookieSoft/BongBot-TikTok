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
                )
                .addStringOption((option) =>
                    option.setName('twitch').setDescription('Their Twitch username, to add a link')
                )
                .addStringOption((option) =>
                    option.setName('instagram').setDescription('Their Instagram username, to add a link')
                ),
            async execute(interaction: GuildInteraction) {
                const { channelId, guildId } = interaction;
                const username = readAccountName(interaction, 'username')!;
                const twitch = readAccountName(interaction, 'twitch');
                const instagram = readAccountName(interaction, 'instagram');
                store.register({ username, channelId, guildId, twitch, instagram });
                return {};
            },
        },
    ];
}

function readAccountName({ options }: GuildInteraction, option: string): string | null {
    return options.getString(option)?.trim().replace(/^@/, '').toLowerCase() ?? null;
}

/** The command shape that bongbot-core registers. */
export interface LiveCommand {
    data: SlashCommandOptionsOnlyBuilder;
    execute(interaction: ChatInputCommandInteraction): Promise<BaseMessageOptions>;
}

/** the commands are only offered in servers */
type GuildInteraction = ChatInputCommandInteraction<'cached'>;
