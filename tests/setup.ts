import { LOGGER } from '@pookiesoft/bongbot-core';

// Replace bongbot-core's default (SQLite) logger with a silent one, so tests never write to ./logs
LOGGER.register(
    'default',
    class SilentLogger {
        info() {}
        debug() {}
        error() {}
    }
);
