import { vi, describe, it, expect } from 'vitest';
import type { ExtendedClient } from '@pookiesoft/bongbot-core';
import buildCommands from '../../src/commands/build_commands.js';

const BOT = {} as ExtendedClient;
const COMMANDS = [{ data: { name: 'register' } }];
const mocks = vi.hoisted(() => ({ commandBuilder: vi.fn(), startLiveNotifications: vi.fn() }));
vi.mock('@pookiesoft/bongbot-core', () => ({ commandBuilder: mocks.commandBuilder }));
vi.mock('../../src/live_notifications.js', () => ({ startLiveNotifications: mocks.startLiveNotifications }));

describe('buildCommands', () => {
    it('starts the notifications and registers their commands', () => {
        mocks.startLiveNotifications.mockReturnValue(COMMANDS);
        mocks.commandBuilder.mockReturnValue(['command JSON']);
        expect(buildCommands(BOT)).toEqual(['command JSON']);
        expect(mocks.startLiveNotifications).toHaveBeenCalledExactlyOnceWith(BOT);
        expect(mocks.commandBuilder).toHaveBeenCalledExactlyOnceWith(BOT, COMMANDS);
    });
});
