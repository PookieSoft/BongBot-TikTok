const PROFILE_DATA = /<script[^>]*id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>(.*?)<\/script>/s;
/** TikTok leaves the profile data out for clients that do not look like a browser */
const HEADERS = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' };
const TIMEOUT_MS = 5_000;
/** TikTok's status code for a username that nobody has, for example after a rename */
const NO_SUCH_USER = 10221;

/** Reads a user's public profile page, as TikTok has no open API for this. */
export function createProfileLookup(caller: PageCaller): ProfileLookup {
    return async (username) => {
        const signal = AbortSignal.timeout(TIMEOUT_MS);
        const page = await caller.get('https://www.tiktok.com', `/@${username}`, null, HEADERS, 'binary', signal);
        const json = page?.data.toString().match(PROFILE_DATA)?.[1];
        const detail = json && JSON.parse(json).__DEFAULT_SCOPE__?.['webapp.user-detail'];
        if (detail?.statusCode === NO_SUCH_USER) return;
        const user = detail?.userInfo?.user;
        if (!user) throw new Error(`TikTok returned no profile for @${username}`);
        const { roomId, nickname, avatarLarger, avatarMedium } = user;
        const isLive = Boolean(roomId) && roomId !== '0';
        return {
            roomId: isLive ? roomId : undefined,
            displayName: nickname,
            avatarUrl: avatarLarger ?? avatarMedium,
        };
    };
}

/** Gives nothing if the account does not exist, and throws if TikTok cannot tell. */
export type ProfileLookup = (username: string) => Promise<TikTokProfile | undefined>;

export interface TikTokProfile {
    /** the stream's ID; missing while the user is offline */
    roomId?: string;
    displayName: string;
    avatarUrl?: string;
}

/** The part of bongbot-core's `Caller` this needs. */
interface PageCaller {
    get(
        url: string,
        path: string,
        params: null,
        headers: Record<string, string>,
        responseType: 'binary',
        signal: AbortSignal
    ): Promise<{ data: Buffer } | null>;
}
