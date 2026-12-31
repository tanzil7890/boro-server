# What is on, what is off, and what each thing needs

A record for the owner of this server. It lists what works today, what is switched off, and
what each thing needs before it can be turned on. It is kept by hand: when something changes,
change its row and the date below.

Last checked: 2026-12-28.

How to check again:

- On the Mac that runs the server, open `http://127.0.0.1:3100/internal/health`. It names the
  computer provider (`sandbox`), the app catalogues (`integrations`), `email` and `billing`.
- Compare the settings file `.env` with `.env.example`. Of about 390 settings, about 70 are
  filled. An empty setting means the feature behind it is off.
- In the app, **Settings** shows what an account can use.

## On today

| Thing                             | How it runs here                                                                     |
| --------------------------------- | ------------------------------------------------------------------------------------ |
| Chat, memory, routines, pages     | Built in. Routines run only while the server runs                                    |
| Files and artifacts               | Stored in a Neon bucket                                                              |
| Database                          | Neon (hosted PostgreSQL), branch `production`                                        |
| Models                            | Each person connects their own in **Settings**, **Models**                           |
| Web search and page reading       | Needs no key (`WEB_PROVIDER`). `PARALLEL_API_KEY` is optional and improves it        |
| Your own MCP servers              | Add them from **Connect apps**                                                       |
| Bots' computers                   | On since 2026-12-28, on this Mac. See [Bots' computers](#bots-computers-on-this-mac) |
| Tasks and alerts in the Mac notch | The bot API (`/api/v1`), with a key the Mac app keeps in the Keychain                |

In-app voice (talking to a bot, hold to talk) has its switch on (`PHONE_CALLS_ENABLED=true`) but
has not been tried here. It needs a voice key: a person's own in **Settings**, or one for the
whole server in `DEPLOYMENT_VOICE` ([guide](./deployment-voice.md)).

## Off because a setting is empty

| Thing                                            | Settings to fill                                                                                                                                    | Needed from outside                         | Guide                                                                        |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ---------------------------------------------------------------------------- |
| App catalogue (Gmail, Slack, Notion and others)  | `COMPOSIO_API_KEY`, or `PIPEDREAM_CLIENT_ID`, `PIPEDREAM_CLIENT_SECRET`, `PIPEDREAM_PROJECT_ID`                                                     | An account with Composio or Pipedream       | [Apps and connectors](./self-host-integrations.md#apps-and-connectors)       |
| Email the server sends (password reset, invites) | `EMAIL_PROVIDER` (`resend` or `smtp`), `EMAIL_API_KEY` or `SMTP_URL`, `EMAIL_FROM`                                                                  | A mail provider and a domain to send from   | [Accounts](./self-host-accounts.md#verification-and-password-recovery-email) |
| A mail address for each bot                      | `INBOUND_EMAIL_DOMAIN`, `INBOUND_EMAIL_SECRET`, `BOT_EMAIL_SMTP_URL`                                                                                | A domain whose mail is handed to the server | [Inbound email](./self-host-inbound-email.md)                                |
| Pictures and video made by bots                  | `MEDIA_GENERATION_PROVIDER` (`fal`, `openai` or `openrouter`), `MEDIA_GENERATION_API_KEY`, `MEDIA_GENERATION_IMAGE_MODEL`                           | A key with that provider                    | [Models](./self-host-models.md)                                              |
| Meetings (a bot joins and takes notes)           | `MEETING_PROVIDER`, `MEETING_API_KEY`, `MEETING_WEBHOOK_SECRET`, `MEETING_PUBLIC_ORIGIN`                                                            | An account with the meeting provider        | [Meetings](./self-host-meetings.md)                                          |
| Phone calls to real numbers                      | `TELEPHONY_PROVIDER=twilio`, `TELEPHONY_ACCOUNT_ID`, `TELEPHONY_API_KEY`, `TELEPHONY_API_SECRET`, `TELEPHONY_WEBHOOK_SECRET`, `TELEPHONY_SPACE_IDS` | A Twilio account and a number               | [Phone calls](./self-host-phone-calls.md)                                    |
| Telegram                                         | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET_TOKEN`                                                                                               | A Telegram bot                              | [Messaging apps](./self-host-integrations.md#messaging-apps)                 |
| WhatsApp                                         | `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`                                                 | A WhatsApp Business account                 | Same guide                                                                   |
| iMessage                                         | `PHOTON_PROJECT_ID`, `PHOTON_PROJECT_SECRET`, `PHOTON_WEBHOOK_SECRET`                                                                               | A Photon project                            | Same guide                                                                   |
| Slack                                            | `SLACK_CLIENT_ID`, `SLACK_CLIENT_SECRET`, `SLACK_BOT_TOKEN`, `SLACK_SIGNING_SECRET`                                                                 | A Slack app                                 | Same guide                                                                   |
| Microsoft Teams                                  | `TEAMS_APP_ID`, `TEAMS_APP_PASSWORD`, `TEAMS_APP_TENANT_ID`                                                                                         | A Teams app                                 | Same guide                                                                   |
| Sign in with Google or Apple                     | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `APPLE_CLIENT_ID`                                                                                       | A sign-in app with Google or Apple          | [Accounts](./self-host-accounts.md)                                          |
| Billing and credits                              | `BILLING_ENABLED` is `false` on purpose. Turning it on also needs `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID`                   | A Stripe account                            | [Billing](./self-host-billing.md)                                            |

**A public address comes first for half of these.** The server listens on this Mac only
(`127.0.0.1`). Telegram, WhatsApp, iMessage, Slack, Teams, inbound mail, phone calls, meetings
and Stripe all have to call the server from the internet. They cannot until the server is hosted
somewhere, or reached through a tunnel.

## Off because nobody is admin

The server has no admin yet, so the Admin pages (server defaults, templates, access) are closed
to everybody. Two ways to make one:

- Signed in as the person who should be admin: **Settings**, **General**, **Account**, **Set up
  admin**, and run the command it shows.
- Or list the address in `BORO_ADMIN_EMAILS` in `.env` and restart the server.

[Guide](./self-host-accounts.md#server-admin-setup).

## Not in Boro for Mac yet

Boro for Mac shows these pages in a web view. A few things need the Mac's own abilities and are
not there yet. Each item needs Swift work in the Mac app, not a setting:

- a bot using this Mac itself (its files and apps), as opposed to its own Linux computer
- pointing at something on the screen and asking about it
- dictation that runs on the Mac
- passkeys
- updates from inside the app

The notch already covers two such things in its own way: news of what a bot
did (peeks, and a dot on the Bots button) and the list of bots (the row on the Tasks page).

## Off until Boro has a website

Some links and services need a website of Boro's own and lead nowhere, on purpose, until it has
one. They use the placeholder domain `boro.invalid`:

- help and documentation links, also the ones bots read to answer questions about the product
- the changelog and community links
- the update feed
- hosted extras such as phone numbers and starter credits

When Boro has a domain, it is one find and replace of `boro.invalid`. The repository address is
already the real one: `github.com/tanzil7890/boro-server`.

## Bots' computers on this Mac

Each bot gets a small Linux machine of its own, run by Apple's open-source `container` runtime.
No Docker is involved and nothing is installed system-wide. It needs a Mac with an Apple chip
and macOS 26 or newer.

| Piece          | Where it is                                                                                    |
| -------------- | ---------------------------------------------------------------------------------------------- |
| Runtime        | `~/Library/Application Support/Boro/Runtime/container-1.7.1`, with `current` pointing at it    |
| Its data       | `~/Library/Application Support/Boro/Runtime/data` (the image, the kernel). About 3.7 GB in all |
| Computer image | `boro/computer:local`, built from `infra/sandboxes/computer`                                   |
| Settings       | In `.env`: `SANDBOX_PROVIDER=local-vm`, `LOCAL_VM_CLI`, `LOCAL_VM_COMPUTER_IMAGE`              |

How it was set up, so it can be done again:

1. Apple's installer for version 1.7.1 was downloaded from the runtime's own releases page and
   checked three ways: its size, its SHA-256 (the value pinned in
   `apps/desktop/src/main/this-computer/mac-runtime.ts`) and its signature (Apple Inc.,
   Containerization, notarized). It was unpacked into the folder above, not installed.
2. The runtime was started from that folder. Its first start downloads a Linux kernel.
3. The image was built with the runtime's own builder, which takes a few minutes:
   `container build -t boro/computer:local infra/sandboxes/computer`. The image the original
   project publishes is not used: its address is a placeholder here.
4. The three settings were written to `.env`. The earlier file is kept beside it as
   `.env.before-computers.local`.

What was checked on 2026-12-28, with a test bot: its computer started in about 13 seconds with
its desktop running, reached the internet, could not reach the Mac or the local network (the
firewall inside the machine was in place), stopped cleanly, and a file written in it was there
again after the next start.

Things to know:

- Boro for Mac starts the runtime before the server and stops it when Boro quits, which stops
  every bot's computer. A runtime you installed yourself is used as it is and never stopped.
- Each computer takes 2 CPUs and 2 GB of memory while it runs (`LOCAL_VM_CPUS`,
  `LOCAL_VM_MEMORY`). A computer is removed when it stops; its files are saved to the bucket
  first and copied back at the next start.
- After a change to `infra/sandboxes/computer`, build the image again with the command above.
- This is the set-up of one Mac, done by hand. Before other people can install Boro and get
  computers, the Mac app has to fetch the runtime and an image by itself, and the image has to
  be published somewhere it can be fetched from.

Other ways to give bots computers, should this one not fit: Docker on the same machine, or
rented machines from a provider. See [Computer providers](./self-host-sandbox-providers.md).
