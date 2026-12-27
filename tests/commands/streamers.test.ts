import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { openSqliteDatabase } from '@pookiesoft/bongbot-core';
import { InteractionContextType } from 'discord.js';
import type { APIEmbed } from 'discord.js';
import { createStreamersCommand } from '../../src/commands/streamers.js';
import { SqliteStreamerStore } from '../../src/providers/sqlite_streamer_store.js';
import { buildInteraction, NICK } from '../utils/command_test_utils.js';
import type { LiveCommand } from '../../src/live_notifications.js';
import type { StreamerStore } from '../../src/providers/types.js';
import type { Setting } from '../utils/command_test_utils.js';

describe('/streamers', () => {
    let store: StreamerStore;
    let command: LiveCommand;

    beforeEach(() => {
        store = new SqliteStreamerStore(openSqliteDatabase(':memory:'));
        command = createStreamersCommand(store);
    });

    afterEach(() => store.close());

    function run(options?: Record<string, string>, setting?: Setting) {
        return command.execute(buildInteraction(options, setting));
    }

    it('lists the streamers of this server to anyone', async () => {
        store.register(NICK);
        store.register({ ...NICK, username: 'zoe_a_', channelId: 'c2' });
        store.register({ ...NICK, username: 'other', guildId: 'g2' });
        const reply = await run({}, { member: [] });
        expect(reply.embeds).toMatchObject([
            {
                description:
                    '[@nick](https://www.tiktok.com/@nick) in <#c1>\n[@zoe\\_a\\_](https://www.tiktok.com/@zoe_a_) in <#c2>',
            },
        ]);
    });

    it('explains how to begin if there are none', async () => {
        const reply = await run();
        expect(reply).toEqual({ content: 'No streamers are registered yet. Add one with `/register`.' });
    });

    it('fits a long list in one message', async () => {
        const longName = 'a_'.repeat(14);
        for (let number = 10; number < 60; number++) store.register({ ...NICK, username: `${longName}${number}` });
        const [embed] = (await run()).embeds as APIEmbed[];
        expect(embed.description!.length).toBeLessThanOrEqual(4_096);
        expect(embed.description).toMatch(/\n…and 25 more$/);
    });

    it('is only offered in servers', () => {
        expect(command.data.toJSON().contexts).toEqual([InteractionContextType.Guild]);
    });
});
