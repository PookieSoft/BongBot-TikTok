import { commandBuilder } from '@pookiesoft/bongbot-core';
import type { ExtendedClient } from '@pookiesoft/bongbot-core';
import { startLiveNotifications } from '../live_notifications.js';

export default function buildCommands(client: ExtendedClient) {
    return commandBuilder(client, startLiveNotifications(client));
}
