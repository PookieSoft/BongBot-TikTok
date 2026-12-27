import { basicStart } from '@pookiesoft/bongbot-core';
import buildCommands from './commands/build_commands.js';

await basicStart('PookieSoft', 'BongBot-TikTok', buildCommands);
