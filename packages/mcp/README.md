# 🔌 `@entur-agent/mcp`

An [MCP](https://modelcontextprotocol.io) server that exposes [`@entur-agent/client`](../client) as
two tools any MCP client can call — Claude Code, Claude Desktop, or anything else speaking the
protocol. One file, stdio transport, no HTTP.

| Tool            | Arguments                                     |
| --------------- | --------------------------------------------- |
| `search_places` | `query`, `limit?`                             |
| `plan_trip`     | `from`, `to`, `dateTime?`, `numTripPatterns?` |

## 🧰 Running it

```bash
bun run start       # stdio — expects an MCP client on the other end
bun run typecheck
```

Register it with Claude Code:

```bash
claude mcp add entur-agent -- bun run /absolute/path/to/packages/mcp/src/index.ts
```

Then just ask, in prose — _"når går neste tog fra Oslo S til Trondheim, og er det noen avvik?"_
The model chains `search_places` → `search_places` → `plan_trip` on its own.

To poke at the tools by hand instead:

```bash
bunx @modelcontextprotocol/inspector bun run packages/mcp/src/index.ts
```

> ℹ️ **MCP tools are not slash commands.** There is no `/search-places`. Only MCP _prompts_ appear
> in the slash menu; _tools_ are called by the model. `/mcp` or `claude mcp list` is how you check
> it's connected.

## ✍️ The descriptions are the prompt

This is the part that isn't ordinary API work. A tool's `description` and its per-parameter
`.describe()` are everything the model knows about it, and they end up mattering more than the
implementation.

Two things each description has to carry, both learned by watching a model get them wrong:

- **Ordering.** `plan_trip` takes NSR ids, so `search_places` has to be called first. The
  description says so in as many words.
- **The silent failure.** A place _name_ passed to `plan_trip` returns an empty list with no error.
  The description states this explicitly, because the model cannot discover it.

`plan_trip` also mentions that the search covers every transport mode, so Oslo → Bergen comes back
as a flight. Without that line the model presents an Avinor itinerary as though it were the train.

## 🧯 Failure handling

**Never throw out of a handler.** A thrown exception becomes a protocol error and the model can't
recover. Both handlers catch, and return `{ content: [...], isError: true }` with `EnturError.kind`
in the message so the model can tell "retry later" from "the tool is broken".

**An empty result is explained, not returned empty.** `plan_trip` with a bad id gets a sentence
pointing at `search_places` rather than a bare "no journeys" — see [`@entur-agent/client`](../client)
for why those two cases are indistinguishable at the API level.

> ⚠️ **stdout belongs to the protocol.** The stdio transport uses stdout for the JSON-RPC stream
> itself, and one stray `console.log` corrupts it — the client disconnects with no error. The
> logger writes `info`/`debug` through `console.log`, so the entry point reassigns
> `console.log = console.error` before anything can log. Everything lands on stderr, where it is
> free.

## 🔭 Logging

Tool calls are logged with their arguments, duration and result count:

```json
{
	"level": "info",
	"message": "Tool call finished",
	"tool": "search_places",
	"durationMs": 157,
	"resultCount": 2,
	"service": "entur-mcp"
}
```

On stderr, per the warning above. `LOG_LEVEL=debug` adds the underlying Entur HTTP lines from
[`@entur-agent/client`](../client).

## 🔗 Relationship to `apps/web`

[`apps/web`](../../apps/web) defines the _same_ two tools again, for the Vercel AI SDK. The
duplication is real but shallow — both are thin wrappers over `@entur-agent/client`, and the two
surfaces want different output: MCP returns formatted text for a chat client to display, the web
agent returns structured objects so the UI can render the tool trace.

The tool descriptions are worth keeping in sync by hand. They were tuned against a real model, and
they are the expensive part.
