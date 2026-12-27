import { PermissionFlagsBits } from 'discord.js';
import type { ChatInputCommandInteraction } from 'discord.js';

/** Each announcement mentions everyone, so only members who may do that themselves can manage them. */
export function checkMember({ memberPermissions }: ChatInputCommandInteraction<'cached'>) {
    if (memberPermissions.has(PermissionFlagsBits.MentionEveryone)) return;
    throw new Error('You need permission to mention @everyone in this channel.');
}
