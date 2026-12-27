import type { Caller } from '@pookiesoft/bongbot-core';
import type { ProfileLookup } from './types.js';

const PROFILE_DATA = /<script[^>]*id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>(.*?)<\/script>/s;
/** TikTok leaves the profile data out for clients that do not look like a browser */
const HEADERS = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' };
const TIMEOUT_MS = 5_000;
/** TikTok's status code for a username that nobody has, for example after a rename */
const NO_SUCH_USER = 10221;

/** Reads a user's public profile page, as TikTok has no open API for this. */
export function createProfileLookup(caller: Pick<Caller, 'get'>): ProfileLookup {
    return async (username) => {
        const signal = AbortSignal.timeout(TIMEOUT_MS);
        const page = await caller.get('https://www.tiktok.com', `/@${username}`, null, HEADERS, 'binary', signal);
        const json = page?.data.toString().match(PROFILE_DATA)?.[1];
        const detail = json && JSON.parse(json).__DEFAULT_SCOPE__?.['webapp.user-detail'];
        if (detail?.statusCode === NO_SUCH_USER) return;
        const user = detail?.userInfo?.user;
        if (!user) throw new Error(`TikTok returned no profile for @${username}`);
        const { roomId, nickname, avatarLarger, avatarMedium } = user;
        return {
            roomId: roomId && roomId !== '0' ? roomId : undefined,
            displayName: nickname,
            avatarUrl: avatarLarger ?? avatarMedium,
        };
    };
}
