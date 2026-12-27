import { InteractionContextType, PermissionFlagsBits } from 'discord.js';
import { buildError } from '@pookiesoft/bongbot-core';
import type {
    BaseMessageOptions,
    ChatInputCommandInteraction,
    MessageFlags,
    SlashCommandOptionsOnlyBuilder,
    SlashCommandStringOption,
} from 'discord.js';
import type { LiveCommand } from '../../live_notifications.js';

const ACCOUNT_NAME = /^[\w.]{1,30}$/;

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

export function buildUsernameOption(option: SlashCommandStringOption) {
    return option.setName('username').setDescription('Their TikTok username').setRequired(true);
}

/** Each announcement mentions everyone, so only members who may do that themselves can manage them. */
export function checkMember({ memberPermissions }: GuildInteraction) {
    if (memberPermissions.has(PermissionFlagsBits.MentionEveryone)) return;
    throw new Error('You need permission to mention @everyone in this channel.');
}

export function readAccountName({ options }: GuildInteraction, option: string): string | null {
    const value = options.getString(option);
    if (value === null) return null;
    const name = value.trim().replace(/^@/, '').toLowerCase();
    if (!ACCOUNT_NAME.test(name)) throw new Error(`The ${option} option is not a valid account name.`);
    return name;
}

/** the commands are only offered in servers */
export type GuildInteraction = ChatInputCommandInteraction<'cached'>;
