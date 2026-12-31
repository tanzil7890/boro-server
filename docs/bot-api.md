# Bot API

Send messages and start tasks from your code. To connect another agent, use the
[MCP server](./mcp-server.md). To work from a terminal, use the [CLI](./cli.md).

The examples use the address of a server on this Mac. If yours runs somewhere else, replace
`http://127.0.0.1:5173` with its address and keep the path.

## API keys

An API key acts as you. It can use the bots you can use in every Space you belong to,
and nothing else in your account.

In **Settings**, under **API keys**, choose **Create key** and give it a name. Boro asks you to
confirm it's you, then shows the key once. Copy it then: Boro keeps only a hash.

In Boro for Mac you do not make this key by hand. Signing in in the Bots window connects the notch
by itself, with a key of its own that Boro keeps in the Mac's Keychain; the **Connect** row on the
same page does it later.

Send the key as `Authorization: Bearer <key>`. Delete a key in the same place to stop everything
using it at once. By default each key may make 60 requests a minute (self-host operators can tune
this with `API_KEY_REQUESTS_PER_MINUTE`, and the per-account key cap with `MAX_API_KEYS_PER_ACCOUNT`);
past that, the answer is `429` with a `Retry-After` header.

## How conversations work

Each bot keeps one conversation with you, the same chat you see in the app, with its own memory.
Every request adds a message to that chat and starts the bot's turn the way a message from the app
does, so you can watch and step in from any device. Send only what is new: earlier messages a
client repeats are already in the chat.

A turn that needs you, such as an approval or a question, waits with status `needs_input`. Answer a
question with a follow-up message; approve or decline an action in the app.

## OpenAI-compatible endpoint

<http://127.0.0.1:5173/api/v1/openapi.json> describes these endpoints and the task API for
tools that read OpenAPI.

Point any OpenAI SDK at `http://127.0.0.1:5173/api/v1` with your key. Models are your bots:
`GET /models` lists them, and `model` takes a bot's id or its exact name.

`GET /models` can include an `avatar` path alongside each bot's name.
Fetch it from the same Boro origin with the same API key in the request header.
The path is not a public link. Each request checks access and returns the current PNG or JPEG
thumbnail. Fall back to initials if the field is absent or the image is unavailable.

```ts
import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "http://127.0.0.1:5173/api/v1",
  apiKey: process.env.BORO_API_KEY,
});

const stream = await client.chat.completions.create({
  model: "Research", // a bot's name or id
  messages: [
    { role: "user", content: "Watch r/LocalLLaMA for new model releases and tell me daily." },
  ],
  stream: true,
});
for await (const chunk of stream) process.stdout.write(chunk.choices[0]?.delta?.content ?? "");
```

`POST /chat/completions` reads the last `user` message and ignores sampling settings: the bot uses
the model it is set to. Streaming sends each reply as the bot posts it. The response carries an
`x-boro-task-id` header, so a long turn can be followed with the task API below. A request that
does not stream returns once the turn settles, or after 15 minutes with what the bot has said so
far, marked `finish_reason: "length"`; the bot keeps working either way. A turn that fails or is cancelled answers with an error, as
the last event of a stream. Token counts are reported as zero.

## Tasks

For long jobs, start a task and come back for the result.

| Request                                                         | Does                                                     |
| --------------------------------------------------------------- | -------------------------------------------------------- |
| `POST /api/v1/tasks` with `{ "bot", "input", "callback_url"? }` | Starts a task                                            |
| `GET /api/v1/tasks/<id>`                                        | Reads it                                                 |
| `GET /api/v1/tasks/<id>/events`                                 | Streams it as server-sent `task` events until it settles |
| `POST /api/v1/tasks/<id>/messages` with `{ "input" }`           | Sends a follow-up, such as an answer                     |
| `POST /api/v1/tasks/<id>/stop`                                  | Stops it, as Stop in the app does                        |

A follow-up to a task that has ended starts a new task. The response is the task the message went
to, so follow its `id`; a callback on the first task reports the new one too.

A task reads:

```json
{
  "id": "…",
  "object": "task",
  "bot_id": "…",
  "status": "working",
  "output": "The bot's replies so far",
  "question": null,
  "error": null,
  "created_at": "…",
  "updated_at": "…"
}
```

`status` is `working`, `needs_input`, `completed`, `failed` or `cancelled`. `question` is what the
bot asked while it needs input.

### Alerts

`GET /api/v1/alerts` streams server-sent `alert` events for as long as you listen: one each time a
bot's turn in one of your chats finishes, fails, or waits on you, wherever the turn was started.
Chats you muted are left out, as in the app.

```json
{
  "object": "alert",
  "kind": "help",
  "title": "Research needs you",
  "body": "Which report should I use?",
  "bot_id": "…",
  "space_id": "…",
  "needs_you": true
}
```

`kind` is `completion`, `failure`, `help` or `takeover`. `needs_you` is true when the bot cannot go
on, or did not finish, until you look.

### Callbacks

With an HTTPS `callback_url`, Boro posts `{ "type": "task.settled", "id": "…", "task": { … } }`
there each time the task completes, fails, is cancelled or needs input. `id`, also sent as the
`x-boro-delivery` header, names that state and stays the same if a delivery is retried, so drop
one you have already handled. A callback carries at most the newest 65,536 characters of output, with
`"truncated": true` when it was cut; read the task for all of it.

The create response includes a `callback_secret`, shown once. It is the same for every task one
key sends to the same address; a new key gets a new secret. Each callback carries `x-boro-signature: t=<unix seconds>,v1=<signature>`,
where the signature is the hex HMAC-SHA256 of `<t>.<raw body>` with that secret. Check it, and
reject an old `t`. A failed delivery is retried with backoff. The address must be public: private
and local addresses are refused.
