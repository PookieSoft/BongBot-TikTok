import { PermissionFlagsBits, PermissionsBitField } from 'discord.js';
import type { ChatInputCommandInteraction } from 'discord.js';

const { ViewChannel, SendMessages, EmbedLinks, MentionEveryone } = PermissionFlagsBits;
export const BOT_PERMISSIONS = [ViewChannel, SendMessages, EmbedLinks, MentionEveryone];
export const NICK = { username: 'nick', channelId: 'c1', guildId: 'g1', twitch: null, instagram: null };

export function buildInteraction(
    options: Record<string, string> = {},
    { member = [MentionEveryone], bot = BOT_PERMISSIONS, isThread = false }: Setting = {}
) {
    return {
        channelId: 'c1',
        guildId: 'g1',
        channel: { isThread: () => isThread },
        memberPermissions: new PermissionsBitField(member),
        appPermissions: new PermissionsBitField(bot),
        options: { getString: (option: string) => options[option] ?? null },
    } as unknown as ChatInputCommandInteraction;
}

export interface Setting {
    member?: bigint[];
    bot?: bigint[];
    isThread?: boolean;
}
