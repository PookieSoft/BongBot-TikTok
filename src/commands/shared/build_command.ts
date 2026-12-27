import { InteractionContextType } from 'discord.js';
import { buildError } from '@pookiesoft/bongbot-core';
import type {
    BaseMessageOptions,
    ChatInputCommandInteraction,
    MessageFlags,
    SlashCommandOptionsOnlyBuilder,
} from 'discord.js';
import type { LiveCommand } from '../../live_notifications.js';

export function buildCommand(
    data: SlashCommandOptionsOnlyBuilder,
    handle: (interaction: GuildInteraction) => Promise<BaseMessageOptions>,
    msgFlag?: MessageFlags.Ephemeral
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
        msgFlag,
        fullDesc: data.toJSON() as LiveCommand['fullDesc'],
    };
}

/** the commands are only offered in servers */
export type GuildInteraction = ChatInputCommandInteraction<'cached'>;
