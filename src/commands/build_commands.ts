import { commandBuilder } from '@pookiesoft/bongbot-core';
import { startLiveNotifications } from '../live_notifications.js';
import type { ExtendedClient } from '@pookiesoft/bongbot-core';

export default function buildCommands(client: ExtendedClient) {
    return commandBuilder(client, startLiveNotifications(client));
}
