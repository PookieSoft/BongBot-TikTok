import { vi, describe, it, expect } from 'vitest';
import { createProfileLookup } from '../../src/providers/tiktok_profile.js';

const USER = {
    roomId: '7607',
    avatarLarger: 'https://example.com/large.jpg',
    avatarMedium: 'https://example.com/m.jpg',
};

describe('createProfileLookup', () => {
    it('requests the profile page like a browser, and gives up after a while', async () => {
        const get = vi.fn().mockResolvedValue(toPage(USER));
        await createProfileLookup({ get })('nick');
        expect(get).toHaveBeenCalledExactlyOnceWith(
            'https://www.tiktok.com',
            '/@nick',
            null,
            { 'User-Agent': expect.stringContaining('Mozilla') },
            'binary',
            expect.any(AbortSignal)
        );
    });

    it.each([
        ['live, with the large picture', USER, { roomId: '7607', avatarUrl: USER.avatarLarger }],
        [
            'live, with the medium picture',
            { ...USER, avatarLarger: undefined },
            { roomId: '7607', avatarUrl: USER.avatarMedium },
        ],
        ['live, without a picture', { roomId: '7607' }, { roomId: '7607', avatarUrl: undefined }],
        ['offline, with an empty room', { roomId: '' }, { avatarUrl: undefined }],
        ['offline, with room 0', { roomId: '0' }, { avatarUrl: undefined }],
        ['offline, without a room', {}, { avatarUrl: undefined }],
    ])('reads a user who is %s', async (_description, user, profile) => {
        await expect(lookUp(toPage(user))).resolves.toEqual(profile);
    });

    it('gives the name that TikTok shows', async () => {
        await expect(lookUp(toPage({ nickname: 'Nick Name' }))).resolves.toHaveProperty('displayName', 'Nick Name');
    });

    it.each([
        ['is empty', null],
        ['has no profile data', { data: Buffer.from('<html></html>') }],
        ['has no user', toPage(undefined)],
    ])('throws if the page %s', async (_description, page) => {
        await expect(lookUp(page)).rejects.toThrow('TikTok returned no profile for @nick');
    });

    it('passes on a failed request', async () => {
        const get = vi.fn().mockRejectedValue(new Error('403'));
        await expect(createProfileLookup({ get })('nick')).rejects.toThrow('403');
    });

    it('gives nothing for an account that does not exist', async () => {
        await expect(lookUp(toPage(undefined, 10221))).resolves.toBeUndefined();
    });
});

function lookUp(page: { data: Buffer } | null) {
    return createProfileLookup({ get: async () => page })('nick');
}

function toPage(user: object | undefined, statusCode = 0) {
    const json = JSON.stringify({ __DEFAULT_SCOPE__: { 'webapp.user-detail': { statusCode, userInfo: { user } } } });
    return { data: Buffer.from(`<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__" type="json">${json}</script>`) };
}
