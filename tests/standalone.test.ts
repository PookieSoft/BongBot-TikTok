import { vi, describe, it, expect } from 'vitest';

const mockBasicStart = vi.fn();
const mockBuildCommands = vi.fn();

vi.doMock('@pookiesoft/bongbot-core', () => ({ basicStart: mockBasicStart }));
vi.doMock('../src/commands/build_commands.js', () => ({ default: mockBuildCommands }));

describe('standalone (TikTok bot entry point)', () => {
    it('starts a bot with the commands', async () => {
        await import('../src/standalone.js');
        expect(mockBasicStart).toHaveBeenCalledExactlyOnceWith('PookieSoft', 'BongBot-TikTok', mockBuildCommands);
    });
});
