import { describe, it, expect } from 'vitest';
import { readSettings } from '../src/settings.js';

const REQUIRED = { TIKTOK_USERNAME: 'nick', LIVE_DISPLAY_NAME: 'Nick', TIKTOK_LIVE_CHANNEL_IDS: '1' };

describe('readSettings', () => {
    it.each([{}, { TIKTOK_USERNAME: '' }])('returns nothing without a username: %o', (env) => {
        expect(readSettings(env)).toBeUndefined();
    });

    it('checks from 15:00 to 18:59 and links only to TikTok by default', () => {
        expect(readSettings(REQUIRED)).toEqual({
            username: 'nick',
            displayName: 'Nick',
            channelIds: ['1'],
            startHour: 15,
            endHour: 18,
            links: [{ name: 'TikTok', url: 'https://www.tiktok.com/@nick/live' }],
        });
    });

    it('reads every channel, without spaces or empty entries', () => {
        expect(readSettings({ ...REQUIRED, TIKTOK_LIVE_CHANNEL_IDS: '1, 2,,3 ' })?.channelIds).toEqual(['1', '2', '3']);
    });

    it('reads the hours', () => {
        const settings = readSettings({ ...REQUIRED, LIVE_START_TIME: '09', LIVE_END_TIME: '23' });
        expect(settings).toMatchObject({ startHour: 9, endHour: 23 });
    });

    it('adds Twitch and Instagram when their switches are set', () => {
        const env = {
            TWITCH_STREAM: 'true',
            TWITCH_USERNAME: 'nick_t',
            INSTA_STREAM: 'true',
            INSTA_USERNAME: 'nick_i',
        };
        expect(readSettings({ ...REQUIRED, ...env })?.links.slice(1)).toEqual([
            { name: 'Twitch', url: 'https://www.twitch.tv/nick_t' },
            { name: 'Instagram', url: 'https://www.instagram.com/nick_i/live' },
        ]);
    });

    it.each([
        ['LIVE_DISPLAY_NAME', { LIVE_DISPLAY_NAME: '' }],
        ['TIKTOK_LIVE_CHANNEL_IDS', { TIKTOK_LIVE_CHANNEL_IDS: undefined }],
        ['TIKTOK_LIVE_CHANNEL_IDS', { TIKTOK_LIVE_CHANNEL_IDS: ' , ' }],
        ['TWITCH_USERNAME', { TWITCH_STREAM: 'true' }],
        ['INSTA_USERNAME', { INSTA_STREAM: 'true' }],
        ['LIVE_START_TIME', { LIVE_START_TIME: 'noon' }],
        ['LIVE_START_TIME', { LIVE_START_TIME: '-1' }],
        ['LIVE_END_TIME', { LIVE_END_TIME: '24' }],
        ['LIVE_START_TIME', { LIVE_START_TIME: '19', LIVE_END_TIME: '18' }],
    ])('names %s when it is wrong: %o', (name, env) => {
        expect(() => readSettings({ ...REQUIRED, ...env })).toThrow(name);
    });
});
