# Boro's server

> **Moved.** Boro's server now lives in the `Server` folder of the
> [boro](https://github.com/tanzil7890/boro) repository, where it is developed. This repository
> is archived at its first commit and is no longer updated.

The part of [Boro](https://github.com/tanzil7890/boro) that the bots live on.

Boro is a Mac app that lives in the notch. Its bots are AI teammates that keep working when the
chat is closed: each has its own conversation, memory, routines, connected apps and a computer.
This repository is the server behind them. It keeps the bots' state, runs their work, and serves
the pages Boro shows in its Bots window.

It sits in the `Server` folder of the [`boro`](https://github.com/tanzil7890/boro) repository as a
git submodule, so one clone brings both:

```bash
git clone --recurse-submodules https://github.com/tanzil7890/boro.git
```

## How the parts fit

```mermaid
flowchart TB
  subgraph mac["Boro for Mac (Swift, the boro repository)"]
    window["Bots window<br/>shows this server's pages"]
    tasks["Notch, Tasks<br/>hands a task to a bot"]
    peeks["Notch peeks<br/>what a bot did or needs"]
  end

  subgraph server["This repository (TypeScript)"]
    web["Web server<br/>pages, /rpc and /api proxy"]
    api["API<br/>sign-in, bots, runs, bot API"]
    worker["Worker<br/>routines, recovery, sweeps"]
    pg[("PostgreSQL")]
    files[("Files<br/>bot homes, uploads")]
  end

  subgraph outside["Behind provider interfaces"]
    models["Model providers"]
    computers["Bots' computers"]
    apps["Apps and tools"]
  end

  window --> web
  tasks -->|"/api/v1, with a key from the Keychain"| api
  api -->|"/api/v1/alerts"| peeks
  web --> api
  api --> pg
  worker --> pg
  api --> files
  api --> models
  api --> computers
  api --> apps
```

- **Boro starts the server itself.** It runs the server from this folder when Boro starts (once
  your bots are connected), when you open the Bots window, or when you hand a bot a task, and
  stops it when Boro quits. A server on another machine works too: give Boro its `https` address
  in Settings, Bots.
- **The Bots window** is this server's web app inside Boro. Signing in there also connects the
  notch: the server hands Boro an API key, which Boro keeps in the Keychain.
- **The notch** talks to the [bot API](./docs/bot-api.md) under `/api/v1`: it starts tasks, follows
  their events, stops them, and listens on `/api/v1/alerts` for what a bot did or needs.
- **The rest of Boro** (the notch, the character, the shelf, tasks on this Mac) lives in the
  `boro` repository and does not need this server. Only the bots do.

## What a bot can do

- Hold one continuing conversation, and keep working in the background.
- Remember what matters between conversations ([memory](./docs/memory.md)).
- Run prompts on a schedule or when something changes ([routines](./docs/routines.md)).
- Use a computer of its own with a browser, a terminal and files ([computer](./docs/computer.md)).
- Read and act in connected apps ([integrations](./docs/integrations.md)), follow written
  know-how ([skills](./docs/skills.md)), and build [pages](./docs/pages.md).
- Work with other bots in one chat ([groups](./docs/groups.md)), within the limits you set
  ([approvals](./docs/approvals.md)).

## Run it

With Boro: open Boro and choose Bots. Boro starts the server and shows it.

By hand, from a clone of `boro`:

```bash
cd Server
cp .env.example .env    # then set the secrets the file names
pnpm install
pnpm dev                # http://127.0.0.1:5173
```

You need Node.js 24.24 or newer in the 24 line (or 26.15.1 or newer), pnpm 12, and PostgreSQL:
`pnpm dev` uses the database in `DATABASE_URL`, or starts one in Docker when there is none.
Every setting is described in [configuration](./docs/self-host-configuration.md).

Then:

- **A model.** Bots need one: Settings, Models ([models](./docs/models.md)).
- **Computers.** Off until `SANDBOX_PROVIDER` is set
  ([computer providers](./docs/self-host-sandbox-providers.md)).
- **Everything else** (web search, email, apps, voice, billing) stays off until you configure it.
  [Setup status](./docs/setup-status.md) lists what is on and what is off.

## What is in here

| Path                                                                    | What it is                                                                                                       |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `apps/api`                                                              | The HTTP server: sign-in, every procedure a client can call, the bot API, webhooks. It also runs the bots' work. |
| `apps/worker`                                                           | Routines, recovery of interrupted work, and periodic jobs.                                                       |
| `apps/web`                                                              | The web app Boro shows in its Bots window, and the small server that serves it.                                  |
| `packages/contracts`, `core`, `db`, `auth`                              | Shared schemas, product logic, the database and sign-in.                                                         |
| `packages/adapter-kit`, `adapters`                                      | Provider interfaces and their implementations: models, computers, apps, storage, the run engine.                 |
| `packages/memory`, `chat-ui`, `ui-web`, `ui-tokens`, `page-kit`, `i18n` | Memory store and shared interface code.                                                                          |
| `infra`                                                                 | Container images, Compose files and operations scripts.                                                          |
| `docs`                                                                  | Guides. Start with [architecture](./docs/architecture.md).                                                       |

The tree also holds other clients of the same server (`apps/desktop`, `apps/mobile`, `apps/cli`,
`apps/chrome`, `apps/exact`). Boro does not publish them: its client is the Mac app.

## Where things stand

- Boro publishes no container images and runs no hosted service. Run the server from a source
  checkout.
- Boro has no website yet. Addresses in the code that need one use the placeholder domain
  `boro.invalid` and lead nowhere, on purpose ([setup status](./docs/setup-status.md)).

## Checks

```bash
pnpm exec biome check .    # format and lint
pnpm checks                # the repository's own conventions
pnpm test                  # unit tests
```

## Secrets

Never commit `.env` or a real key, password or token: this repository is public. Test values are
plain fakes that no scanner mistakes for a credential, and a hook checks every push
([contributing](./CONTRIBUTING.md#secrets)). To report a vulnerability, see
[SECURITY.md](./SECURITY.md).

## Licence

Apache License 2.0. See [LICENSE](./LICENSE) and [NOTICE](./NOTICE).
