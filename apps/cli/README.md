# Boro CLI

Chat with your [Boro](https://github.com/tanzil7890/boro) bots and delegate tasks from a terminal or script.

## Install

Requires Node.js 24.24.0 or newer in the 24.x line, or Node.js 26.15.1 or newer.

```sh
npm install --global @boro/cli
```

## Connect to Boro

In Boro, open **Settings → API keys** and create a key. Enter the key
when prompted. If your server runs somewhere else, replace `http://127.0.0.1:5173` with its address.

```sh
boro login --url http://127.0.0.1:5173
boro bots
```

## Chat and delegate tasks

Use a bot's exact name or the ID shown by `boro bots`. The examples use a bot
named `Research`.

```sh
boro chat Research "Summarize this week's release notes"
boro task create Research "Compare these three vendors and report back"
boro task get TASK_ID
boro task wait TASK_ID
boro task send TASK_ID "Include pricing in the comparison"
```

Replace `TASK_ID` with the ID printed by `boro task create`. Add `--wait` to
`task create` or `task send` to wait in the same command. Add `--json` to bot,
chat, or task commands for machine-readable output. For scripts, set
`BORO_URL` and `BORO_API_KEY` to override the saved login.

Run `boro --help` for command options. See the
[Boro API documentation](https://github.com/tanzil7890/boro-server/blob/main/docs/bot-api.md)
for more on authentication, tasks, and callbacks.
