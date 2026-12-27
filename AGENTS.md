# Project: BongBot-TikTok

## Project Description

Tells Discord channels when a TikTok streamer goes live. It runs standalone (Node, in Docker) and is also published as a package that composite bots start. Shared infrastructure (start-up, HTTP client, loggers) lives in the `@pookiesoft/bongbot-core` package.

Its commands are `/register`, `/unregister` and `/streamers`.

## Tech Stack:

- Bot: TypeScript, Node 26 (distroless Docker image)
- Bundler: esbuild
- Testing: Vitest (`@vitest/coverage-v8`)
- Core Library: @pookiesoft/bongbot-core

## Code Conventions

Follow the TypeScript conventions in [`.claude/skills/typescript/SKILL.md`](.claude/skills/typescript/SKILL.md): naming and casing (including `snake_case` file names), formatting, file layout order, early returns, `interface` vs `type`, imports, type co-location, constant naming and dependency injection. Read it before writing or reviewing code.

The rules in this file are specific to this project and take precedence over the skill where they are more detailed.

## Project Structure

- `src/` - Main source code
    - `standalone.ts` - Entry point for the standalone bot
    - `index.ts` - Package exports for composite bots
    - `live_notifications.ts` - `startLiveNotifications`: joins the parts below, and holds the package's public types
    - `commands/` - One file per slash command
        - `build_commands.ts` - Starts the notifications and registers their commands, for the standalone bot
        - `shared/build_command.ts` - Limits a command to servers, and turns its errors into replies
        - `shared/permissions.ts` - What the member and the bot must be allowed to do
        - `shared/account_name.ts` - The username option, and reading account names
    - `services/stream_watcher.ts` - Checks every streamer every 2 minutes, and announces each new stream
    - `providers/` - Where the data comes from
        - `types.ts` - The `StreamerStore` and `ProfileLookup` contracts
        - `sqlite_streamer_store.ts` - Keeps the registered streamers and their last stream in SQLite
        - `tiktok_profile.ts` - Reads a user's TikTok page to see whether they are live
- `tests/` - Test files, mirroring the `src/` layout
    - `setup.ts` - A silent logger, so tests never write to `logs/`
    - `utils/` - Shared test helpers
- `daemons/` - systemd units for production and per-branch dev deployments
- `data/`, `logs/` - The database and runtime logs (in `.gitignore`, never commit)

## Important Notes

- API calls should use `Caller` from `@pookiesoft/bongbot-core`
- New components should have an accompanying test file and aim for 100% coverage
- Dependency Injection should be used to reduce individual complexity
- Published types must not import `@pookiesoft/bongbot-core`, because consumers may not have it. `tests/published_types.test.ts` checks this
- TikTok has no open API for this, so `tiktok_profile.ts` depends on data inside the public page. If TikTok changes the page, lookups fail and are logged at `debug`

## Test-Driven Development (Mandatory)

Every change in behaviour MUST strictly follow TDD using the Red-Green-Refactor cycle, however small or trivial it seems.

Tests assert behaviour, not implementation. A change that does not alter behaviour (e.g. re-architecting a service) needs no new failing test. The existing tests must cover the code and pass before and after, without changing what they assert. If coverage is missing, first add tests for the current behaviour.

1. **Red** - Write a failing test first that describes the desired behaviour. Run it and confirm it fails for the expected reason (not a syntax/import error) before writing any production code.
2. **Green** - Write the minimum production code needed to make the failing test pass. Do not add untested behaviour, speculative features, or extra branches.
3. **Refactor** - With all tests green, clean up the code and tests while keeping the full suite passing. Re-run tests after every refactor. Read the whole diff for the cycle, looking for duplication, dead branches, needless types and overlapping tests.

Rules:

- Never change behaviour in `src/` without a failing test that requires the change.
- Work in small increments: one behaviour per Red-Green-Refactor cycle.
- Bug fixes start with a test that reproduces the bug and fails before the fix is applied.
- Do not delete, skip (`.skip`, `xit`, `.todo`), or weaken existing tests to make a change pass. If a test is genuinely wrong, fix the test as its own explicit step and explain why.
- Run the relevant test file after each step, and run the full suite (`npm test`) before considering a task complete. Coverage must not decrease.
- When reporting work, state the test(s) written, that they were observed failing, and that they now pass.
- Commit each cycle in three steps: the test as one commit, the code that passes it as the second, then a separate `refactor:` commit.
- Every cycle needs its `refactor:` commit. If there is nothing to refactor, add an empty one that says so: `git commit --allow-empty -m "refactor: nothing to refactor in <cycle>"`.
- A PR that changes behaviour without a `refactor:` commit for each cycle will be rejected.
- Negative paths must be explicitly tested. If a branch is unreachable, ask "why". If it is truly unreachable, remove it.

### Final pass: remove verbosity

After complete, validate all code with a sub agent for verbose logic, and refactor away any verbosity as a final pass to ensure minimal code is the final output.

The sub agent gives an unbiased review, because it starts with a fresh context and has this one task.

## Build and Development Commands

```bash
# Build the standalone bot / the package
npm run build
npm run build:lib

# Build and run in Docker for dev (requires docker and NODE_AUTH_TOKEN)
npm run build-dev

# Run all tests with coverage (must stay at 100%)
npm test

# Run a single test file (coverage off, as one file cannot reach 100%)
npx vitest run --coverage.enabled=false tests/commands/register.test.ts

# Check types and formatting
npm run typecheck
npm run format:check
```

### Testing Setup

- Import test APIs from `vitest`; globals are not enabled.
- Pass fakes in through the parameters of `startLiveNotifications`, `watchStreams`, the `create…Command` functions and `createProfileLookup`. No test may reach TikTok or Discord.
- Use `vi.useFakeTimers()` for time-dependent tests.
- `npm test` writes `coverage/` and `test-results/junit.xml`, which the shared CI reads. Keep those reporters when changing the config.
