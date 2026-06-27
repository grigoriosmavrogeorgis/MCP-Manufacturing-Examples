# MCP server — the AI bridge (TypeScript)

A small [Model Context Protocol](https://modelcontextprotocol.io) server that connects an AI agent to the custom Business Central API published by the [`al-extension/`](../al-extension/). It authenticates with OAuth2 client credentials and exposes a handful of MCP *tools*.

## Tools

| Tool | Type | Maps to | Example question |
| --- | --- | --- | --- |
| `list_production_orders` | read | `productionOrders` API | "Show me the late orders for Work Center 2." |
| `get_work_center_load` | read | `workCenterLoads` API | "Which machine is our bottleneck today?" |
| `get_shop_floor_briefing` | read | both | "Give me the morning shop-floor briefing." |
| `release_production_order` | write | `ShopFloorActions` action | "Release order 1011001 to production." |
| `change_production_order_status` | write | `ShopFloorActions` action | "Move 1011001 from Released to Finished." |

## Prerequisites

- **Node 18+** (uses the global `fetch`).
- The [`al-extension/`](../al-extension/) published to a BC **sandbox**, with the `ShopFloorActions` web service registered (the install codeunit does this).
- An **Entra (Azure AD) app registration** with the Business Central API permission and admin consent, plus a client secret. See [docs/setup.md](../docs/setup.md).

## Configure & run

```bash
cp .env.example .env     # fill in tenant, environment, client id/secret, company
npm install
npm run build
npm start
```

`npm start` runs the server on **stdio** — that's how desktop agents launch it. To use it from Claude Desktop, point its config at the built file (see [../examples/claude_desktop_config.json](../examples/claude_desktop_config.json)) and let the client spawn it; you don't normally run `npm start` by hand except to smoke-test.

## How it fits together

```
src/
  config.ts            # typed env config, fails fast if something's missing
  bcClient.ts          # OAuth2 token cache + apiGet() (read) + callAction() (write)
  index.ts             # builds the McpServer, registers tools, serves on stdio
  tools/
    productionOrders.ts # list_production_orders
    workCenterLoad.ts   # get_work_center_load
    briefing.ts         # get_shop_floor_briefing
    actions.ts          # release_production_order, change_production_order_status
```

The read tools translate a question into an OData query against the custom API (e.g. `$filter=isOverdue eq true and sourceNo eq 'WC2'`). The write tools POST to OData V4 unbound actions on the `ShopFloorActions` codeunit and surface the `{ success, message, ... }` envelope back to the agent.

## Smoke test without an agent

You can talk to a stdio MCP server with the official inspector:

```bash
npx @modelcontextprotocol/inspector node dist/index.js
```

That opens a UI where you can list the tools and invoke them with arguments — handy for confirming auth and the BC endpoints before wiring up Claude.

## Security notes

- The `.env` (with the client secret) is git-ignored. Never commit it. For anything beyond a demo, use a secret store.
- This server runs with the app registration's permissions. Scope a **dedicated permission set** in BC (read on manufacturing data, execute on the codeunit) rather than granting SUPER.
- Write tools change data. Keep them pointed at a **sandbox** while you experiment.
