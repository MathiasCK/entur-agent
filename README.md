# 🚆 Entur-agent

An agentic travel assistant for Norwegian public transport. Ask in plain language — _"når går neste
tog fra Oslo S til Trondheim, og er det noen avvik?"_ — and a language model answers by calling real
tools against [Entur](https://developer.entur.no)'s open APIs, with every tool call visible as it
happens.

The same two tools are exposed twice: to a web chat app, and as an **MCP server** you can plug into
Claude Code or Claude Desktop.

## 📖 Overview

A [Turborepo](https://turbo.build/repo) monorepo on [Bun](https://bun.sh/) workspaces. Apps in
`apps/`, shared packages in `packages/`, every task run through Turbo from the root:

| Workspace                            | What it is                                                                                                                                                                          |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`packages/client`](packages/client) | `@entur-agent/client` — the Entur layer. `searchPlaces` (Geocoder v3, REST) and `planTrip` (JourneyPlanner v3, GraphQL), zod-validated, typed queries via codegen. No LLM anywhere. |
| [`packages/mcp`](packages/mcp)       | `@entur-agent/mcp` — an MCP server exposing both as `search_places` and `plan_trip` over stdio.                                                                                     |
| [`apps/web`](apps/web)               | `@entur-agent/web` — Next.js 16 chat app. Vercel AI SDK `ToolLoopAgent` on Gemini 3.8 Flash, streamed with `useChat`, tool trace rendered live.                                     |

## 📁 Project Structure

```
entur-agent/
├── packages/
│   ├── client/                 # 🚆 @entur-agent/client — the Entur layer, no LLM
│   │   └── src/
│   │       ├── http.ts         #    the only networking: timeouts, 429, GraphQL envelopes
│   │       ├── errors.ts       #    EnturError + kind (http | network | timeout | …)
│   │       ├── places.ts       #    Geocoder v3  → EnturPlace[]
│   │       ├── trips.ts        #    JourneyPlanner v3 → TripPattern[]
│   │       └── gql/            #    🤖 generated — never edit
│   │
│   └── mcp/                    # 🔌 @entur-agent/mcp — MCP server over stdio
│       └── src/index.ts        #    two tools; the descriptions are the prompt
│
├── apps/
│   └── web/                    # 💬 @entur-agent/web — Next.js 16 chat app
│       ├── app/                #    route handler + layout + a one-line page.tsx
│       ├── components/pages/   #    one component per route (Skeleton/Unsuspended/Suspense)
│       ├── components/ui/      #    shadcn primitives
│       └── lib/entur-agent.ts  #    the agent and its two tools
│
├── .graphqlrc.ts               # 🤖 codegen + VS Code GraphQL (one config, repo root)
├── turbo.json                  # ⚙️ task pipeline
├── tsconfig.base.json          # 🧬 shared TS config
├── biome.json                  # 🧹 formatter + linter
└── bunfig.toml
```

### Shared config

- [`tsconfig.base.json`](tsconfig.base.json) — strict base; each workspace extends it and adds its own `lib`, `jsx` and aliases.
- [`biome.json`](biome.json) — tabs, double quotes, kebab-case filenames, `../` imports banned. Skips generated output (`packages/client/src/gql`).
- [`.graphqlrc.ts`](.graphqlrc.ts) — lives at the root so the VS Code GraphQL extension can find it by walking up from any file, and so `bun run codegen` resolves the same config.

## 🚀 Technology Stack

- **Runtime / package manager**: [Bun](https://bun.sh/) ⚡
- **Language**: TypeScript 💙 · [zod](https://zod.dev/) at every trust boundary
- **Data**: [Entur](https://developer.entur.no) Geocoder v3 (REST) + JourneyPlanner v3 (GraphQL), typed with [graphql-codegen](https://the-guild.dev/graphql/codegen) `client-preset`
- **Agent**: [Vercel AI SDK](https://ai-sdk.dev) v7 `ToolLoopAgent` · [Gemini 3.8 Flash](https://aistudio.google.com) via `@ai-sdk/google` (free tier)
- **Protocol**: [Model Context Protocol](https://modelcontextprotocol.io) TypeScript SDK
- **Web**: Next.js 16 (App Router) · React 19 · Tailwind v4 + [shadcn/ui](https://ui.shadcn.com)
- **Error handling**: [`@mckio/utils`](https://www.npmjs.com/package/@mckio/utils) — tuple-style `tryCatch`
- **Tooling**: [Biome](https://biomejs.dev) (no Prettier, no ESLint) · [Turborepo](https://turbo.build/repo)

## 📋 Prerequisites

- [Bun](https://bun.sh/)
- A [Google AI Studio API key](https://aistudio.google.com) — free tier, no payment card. Only needed for `apps/web`; the MCP server and the Entur package need none.

```bash
bun install
```

## 🧰 Monorepo (Turborepo)

```bash
bun run dev        # all dev servers
bun run build
bun run typecheck
bun run lint       # biome check .
bun run format     # biome check --write .
bun run test       # 10 tests against the live Entur API
bun run codegen    # regenerate GraphQL types from Entur's live schema
```

Per-workspace:

```bash
bunx turbo run dev --filter=@entur-agent/web
bunx turbo run test --filter=@entur-agent/client
```

## 🔐 Environment

|                                | Where                 | Required                                 |
| ------------------------------ | --------------------- | ---------------------------------------- |
| `GOOGLE_GENERATIVE_AI_API_KEY` | `apps/web/.env.local` | Yes, for the web app                     |
| `ET_CLIENT_NAME`               | anywhere              | No — defaults to `mathiasck-entur-agent` |

Entur needs no API key, but it does require an `ET-Client-Name` header identifying the caller, and
rate-limits clients that don't send one.

## 🏃 Running it

**The chat app:**

```bash
echo 'GOOGLE_GENERATIVE_AI_API_KEY=...' > apps/web/.env.local
bun run dev
```

**The MCP server, in Claude Code:**

```bash
claude mcp add entur-agent -- bun run $(pwd)/packages/mcp/src/index.ts
```

Then ask in prose. The model chains the tools itself; no prompt engineering on your side.

## 🔭 Observability

Every workspace logs structured JSON through [`@mckio/utils`](https://www.npmjs.com/package/@mckio/utils)'s `createLogger`, tagged with a `service` field:

```json
{
	"level": "info",
	"message": "Tool call finished",
	"time": "2026-12-08T09:10:51.409Z",
	"tool": "search_places",
	"durationMs": 157,
	"resultCount": 2,
	"service": "entur-mcp"
}
```

| Service           | What it records                                                                                                                 |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `entur-client`    | Every Entur HTTP request — method, path, status, duration. Successes at `debug`, non-2xx at `warn`, network/timeout at `error`. |
| `entur-mcp`       | Tool calls with arguments, duration and result count. **Written to stderr** — stdout is the JSON-RPC channel.                   |
| `entur-agent-web` | One child logger per request (`requestId`), then each tool call and a final line with step count, duration and token usage.     |

`LOG_LEVEL=debug` turns on the per-request Entur lines; everything that matters when something breaks is at `info` or above by default.

## 📚 Per-workspace docs

|                                                          |                                                                                                                        |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| [`packages/client/README.md`](packages/client/README.md) | The two-layer schema/domain split, why `delayMinutes` is computed, and the four Entur gotchas that cost the most time. |
| [`packages/mcp/README.md`](packages/mcp/README.md)       | Registering the server, why tool descriptions matter more than the code, and the stdout trap.                          |
| [`apps/web/README.md`](apps/web/README.md)               | The agent, the tool trace UI, env setup, token costs, and what changed in AI SDK v7.                                   |

## 📝 Notes

- **Generated code**: `packages/client/src/gql/` is written by `bun run codegen` and committed so a fresh clone typechecks. Re-run it after touching any GraphQL query — otherwise `graphql()` quietly falls back to `string` and the types become `any`.
- **Tests hit the live API.** Slower, needs a network, and catches the one class of bug fixtures never do: Entur changing shape.
- **Next's generated route types** (`LayoutProps`, `PageProps`, `RouteContext`) land in `.next/dev/types`, so `typecheck` fails on a fresh clone until `bun run dev` has run once.

## License

MIT
