# MCP server

Connect an MCP client to your Boro bots to start tasks, read replies and answer questions.

## Connect with OAuth

Add `http://127.0.0.1:5173/api/mcp` to your client as a Streamable HTTP server.
Sign in to Boro and approve access to your bots.

If your server runs somewhere else, replace `http://127.0.0.1:5173` with its address and keep
`/api/mcp`. OAuth requires HTTPS except on HTTP loopback addresses for local development.

Disconnect a signed-in client under **Settings → General → MCP clients**.

## Connect with an API key

[Create an API key](./bot-api.md#api-keys) and replace `<your key>` in your client's JSON config.

```json
{
  "mcpServers": {
    "boro": {
      "type": "http",
      "url": "http://127.0.0.1:5173/api/mcp",
      "headers": { "Authorization": "Bearer <your key>" }
    }
  }
}
```

## Tools

The server provides `list_bots`, `create_task`, `get_task` and `send_task_message`. The task tools wait up
to `wait_seconds` (60 by default) for the task to settle before they return.

See [Tasks](./bot-api.md#tasks) for task statuses and follow-up messages.
