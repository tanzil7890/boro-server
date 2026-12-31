# CLI

The Boro CLI lets you chat with bots and delegate tasks from your terminal.

## Install

Install
[`@boro/cli` from npm](https://www.npmjs.com/package/@boro/cli) with Node.js 24.24.0 or newer in the 24.x line, or Node.js 26.15.1 or newer.

```sh
npm install --global @boro/cli
```

## Sign in

[Create an API key](./bot-api.md#api-keys), then enter it when prompted. The CLI saves
your URL and key. If your server runs somewhere else, replace `http://127.0.0.1:5173` with its address.

```sh
boro login --url http://127.0.0.1:5173
boro bots
```

## Chat and run tasks

Replace `Research` with a bot name or ID from `boro bots`.

```sh
boro chat Research "What changed on our pricing page this week?"
boro task create Research "Watch for new model releases and report daily" --wait
boro task wait TASK_ID
boro task send TASK_ID "Yes, post it"
```

Replace `TASK_ID` with the ID returned by `boro task create`.

`BORO_URL` and `BORO_API_KEY` override the saved login. Add `--json` for machine-readable
output.

## Build from source

From a checkout of the repository, run:

```sh
pnpm install
pnpm --filter @boro/cli build
alias boro="node $PWD/apps/cli/dist/boro.js"
```
