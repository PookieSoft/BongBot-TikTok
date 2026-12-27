import { basicStart, commandBuilder } from '@pookiesoft/bongbot-core';
import { startLiveNotifications } from './live_notifications.js';

await basicStart('PookieSoft', 'BongBot-TikTok', (bot) => commandBuilder(bot, startLiveNotifications(bot)));
