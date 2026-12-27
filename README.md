# BongBot-TikTok

![Build Status](https://img.shields.io/github/actions/workflow/status/PookieSoft/BongBot-TikTok/deploy.yml?label=Production%20Deploy&logo=github)
![Coverage](https://codecov.io/gh/PookieSoft/BongBot-TikTok/branch/main/graph/badge.svg)
![License](https://img.shields.io/github/license/PookieSoft/BongBot-TikTok)

Tells Discord channels when a TikTok streamer goes live. It is a microservice in the BongBot ecosystem: run it as its own bot, or start it inside yours.

- It checks the streamer's TikTok page every minute during the hours you choose.
- When they are live, it sends one message to each channel, at most once a day. **The message mentions `@everyone`.**
- If one channel fails, the others still get the message, and the failure is logged.

## Run with Docker

You need [Docker](https://www.docker.com/get-started) and a Discord bot token from the [Discord Developer Portal](https://discord.com/developers/applications). Turn on the Message Content intent there. In each channel, the bot needs the View Channel, Send Messages, Embed Links and Mention Everyone permissions.

The build needs `NODE_AUTH_TOKEN`, a GitHub token with the `read:packages` scope.

```bash
git clone https://github.com/PookieSoft/BongBot-TikTok.git
cd BongBot-TikTok
cp .env.example .env    # then fill it in
npm run build-dev
```

## Environment Variables

| Variable                  | Required        | Description                                                                        |
| ------------------------- | --------------- | ---------------------------------------------------------------------------------- |
| `DISCORD_API_KEY`         | ✅              | Your Discord bot token                                                             |
| `DISCORD_CHANNEL_ID`      | ❌              | Channel for the info card on bot launch                                            |
| `ENV`                     | ❌              | `prod` shows the release version on the info card; anything else shows `dev build` |
| `BRANCH`                  | ❌              | Branch whose latest commit the info card shows (default `main`)                    |
| `DEFAULT_LOGGER`          | ❌              | `default` logs to a SQLite database in `logs`; `file` logs to a text file there    |
| `TZ`                      | ❌              | Time zone of the live hours, e.g. `Europe/London`                                  |
| `TIKTOK_USERNAME`         | ❌              | The streamer, without the `@`. Without it, notifications are off                   |
| `LIVE_DISPLAY_NAME`       | With a username | The name shown in the message                                                      |
| `TIKTOK_LIVE_CHANNEL_IDS` | With a username | Discord channel IDs, separated by commas                                           |
| `LIVE_START_TIME`         | ❌              | First hour to check, `0` to `23` (default `15`)                                    |
| `LIVE_END_TIME`           | ❌              | Last hour to check, up to its last minute (default `18`, which ends at 18:59)      |
| `TWITCH_STREAM`           | ❌              | Any text adds a Twitch link, even `false`. Leave empty to turn it off              |
| `TWITCH_USERNAME`         | With the switch | Twitch username                                                                    |
| `INSTA_STREAM`            | ❌              | Any text adds an Instagram link, even `false`. Leave empty to turn it off          |
| `INSTA_USERNAME`          | With the switch | Instagram username                                                                 |

The bot stops at startup and says which setting is wrong if a required one is missing, or the hours are not valid. The hours cannot run past midnight.

## Try It Out

1. Set `TIKTOK_USERNAME` to someone who is live now, and `TIKTOK_LIVE_CHANNEL_IDS` to a test channel.
2. Set `LIVE_START_TIME=0` and `LIVE_END_TIME=23`.
3. Start the bot. The message arrives within about a minute.

Restart the bot to get the message again on the same day.

If nothing arrives, check the logs. Failed lookups are logged at the `debug` level.

## Use in Your Own Bot

Install `@pookiesoft/bongbot-tiktok` from GitHub Packages, then start it with your discord.js client:

```ts
import { startLiveNotifier } from '@pookiesoft/bongbot-tiktok';

startLiveNotifier(client);
```

It reads the [environment variables](#environment-variables) above, and throws if one is wrong. To choose the settings in code, pass `{ settings }`. You can also pass your own `logger`, or a `findProfile` function that replaces the TikTok lookup.

## Contributing

1. Branch from `main`. See [AGENTS.md](AGENTS.md) for the conventions, and [CONTRIBUTING.md](CONTRIBUTING.md) for the rules on using AI.
2. Open a pull request with a `major`, `minor` or `patch` label. CI tests it and starts the dev bot for an hour.
3. Merging releases a new version of the Docker image and the package.

## License

[MIT](LICENSE)
