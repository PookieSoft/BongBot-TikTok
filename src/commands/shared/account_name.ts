import type { SlashCommandStringOption } from 'discord.js';
import type { GuildInteraction } from './build_command.js';

const ACCOUNT_NAME = /^[\w.]{1,30}$/;

export function buildUsernameOption(option: SlashCommandStringOption) {
    return option.setName('username').setDescription('Their TikTok username').setRequired(true);
}

export function readAccountName({ options }: GuildInteraction, option: string): string | null {
    const value = options.getString(option);
    if (value === null) return null;
    const name = value.trim().replace(/^@/, '').toLowerCase();
    if (!ACCOUNT_NAME.test(name)) throw new Error(`The ${option} option is not a valid account name.`);
    return name;
}
