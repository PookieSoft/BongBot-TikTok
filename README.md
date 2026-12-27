# BongBot-TikTok

![Build Status](https://img.shields.io/github/actions/workflow/status/PookieSoft/BongBot-TikTok/deploy.yml?label=Production%20Deploy&logo=github)
![Coverage](https://codecov.io/gh/PookieSoft/BongBot-TikTok/branch/main/graph/badge.svg)
![License](https://img.shields.io/github/license/PookieSoft/BongBot-TikTok)

Tells Discord channels when a TikTok streamer goes live. It is a microservice in the BongBot ecosystem: run it as its own bot, or start it inside yours.

- Streamers are registered with a command, in the channel that should hear about them.
- It checks each streamer's TikTok page every 2 minutes, all day.
- Each new stream gets one message. **The message mentions `@everyone`.**
- A stream that drops and returns within 15 minutes is not announced again.
- If an account does not exist for a whole day, for example after a rename, the bot says so in the channel and stops checking it. Register the new name with `/register`.

## Commands

| Command                                   | What it does                                                              | Who can use it                                     |
| ----------------------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------- |
| `/register username [twitch] [instagram]` | Announces the streamer in this channel. Use it again to change the links. | Members who may mention `@everyone` in the channel |
| `/unregister username`                    | Stops announcing the streamer in this channel                             | The same members                                   |
| `/streamers`                              | Lists the server's registered streamers                                   | Everyone                                           |

## Run with Docker

You need [Docker](https://www.docker.com/get-started) and a Discord bot token from the [Discord Developer Portal](https://discord.com/developers/applications). Turn on the Message Content intent there, and invite the bot with the `bot` and `applications.commands` scopes. In each channel, the bot needs the View Channel, Send Messages, Embed Links and Mention Everyone permissions. In a thread, it needs Send Messages in Threads instead of Send Messages.

The build needs `NODE_AUTH_TOKEN`, a GitHub token with the `read:packages` scope.

```bash
git clone https://github.com/PookieSoft/BongBot-TikTok.git
cd BongBot-TikTok
cp .env.example .env    # then fill it in
npm run build-dev
```

**Keep `/app/data` on a volume, or the registered streamers are lost when the container is replaced.** `npm run build-dev` uses `./data`.

## Environment Variables

| Variable               | Required | Description                                                                        |
| ---------------------- | -------- | ---------------------------------------------------------------------------------- |
| `DISCORD_API_KEY`      | ✅       | Your Discord bot token                                                             |
| `DISCORD_CHANNEL_ID`   | ❌       | Channel for the info card on bot launch                                            |
| `ENV`                  | ❌       | `prod` shows the release version on the info card; anything else shows `dev build` |
| `BRANCH`               | ❌       | Branch whose latest commit the info card shows (default `main`)                    |
| `DEFAULT_LOGGER`       | ❌       | `default` logs to a SQLite database in `logs`; `file` logs to a text file there    |
| `TIKTOK_DATABASE_PATH` | ❌       | Where the registered streamers are kept (default `./data/tiktok.db`)               |

## Try It Out

1. Start the bot.
2. In a test channel, run `/register` with the username of someone who is live now.
3. The message arrives within about 2 minutes, or 4 if several streamers are registered.

To get the message again, run `/unregister` and then `/register`.

If nothing arrives, check the logs. Failed lookups are logged at the `debug` level.

## Move from 0.1

Version 1.0 no longer reads `TIKTOK_USERNAME`, `TIKTOK_LIVE_CHANNEL_IDS` or the `LIVE_*`, `TWITCH_*` and `INSTA_*` variables. Run `/register` once in each channel instead. The name in the message now comes from the TikTok profile.

## Use in Your Own Bot

Install `@pookiesoft/bongbot-tiktok` from GitHub Packages. Call `startLiveNotifications` with your discord.js client, and register the commands it returns:

```ts
import { commandBuilder } from '@pookiesoft/bongbot-core';
import { startLiveNotifications } from '@pookiesoft/bongbot-tiktok';

const buildCommands = (bot) => commandBuilder(bot, startLiveNotifications(bot, { logger: bot.logger }));
```

Pass your `logger`, because the package has its own copy of bongbot-core. You can also pass a `databasePath`, or a `findProfile` function that replaces the TikTok lookup.

## Contributing

1. Branch from `main`. See [AGENTS.md](AGENTS.md) for the conventions, and [CONTRIBUTING.md](CONTRIBUTING.md) for the rules on using AI.
2. Open a pull request with a `major`, `minor` or `patch` label. CI tests it and starts the dev bot for an hour.
3. Merging releases a new version of the Docker image and the package.

## License

[MIT](LICENSE)
