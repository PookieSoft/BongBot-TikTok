import { PermissionFlagsBits } from 'discord.js';
import type { ChatInputCommandInteraction } from 'discord.js';

/** Each announcement mentions everyone, so only members who may do that themselves can manage them. */
export function checkMember({ memberPermissions }: ChatInputCommandInteraction<'cached'>) {
    if (memberPermissions.has(PermissionFlagsBits.MentionEveryone)) return;
    throw new Error('You need permission to mention @everyone in this channel.');
}

export function checkBot({ appPermissions, channel }: ChatInputCommandInteraction<'cached'>) {
    const missing = appPermissions.missing([
        PermissionFlagsBits.ViewChannel,
        channel?.isThread() ? PermissionFlagsBits.SendMessagesInThreads : PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.EmbedLinks,
        PermissionFlagsBits.MentionEveryone,
    ]);
    if (!missing.length) return;
    const names = missing.map((name) => name.replace(/\B[A-Z]/g, ' $&'));
    throw new Error(`In this channel, I still need these permissions: ${names.join(', ')}`);
}
