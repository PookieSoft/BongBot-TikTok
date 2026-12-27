import { basicStart } from '@pookiesoft/bongbot-core';
import { startLiveNotifier } from './live_notifier.js';
import { readSettings } from './settings.js';

/** read first, so that wrong settings stop the bot before it goes online */
const settings = readSettings();
startLiveNotifier(await basicStart('PookieSoft', 'BongBot-TikTok', () => []), { settings });
