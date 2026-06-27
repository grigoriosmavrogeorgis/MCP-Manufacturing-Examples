# Setup — end to end

From an empty sandbox to "which machine is our bottleneck today?" in five steps.

```
Entra app  ──►  AL extension (API + actions)  ──►  MCP server (.env)  ──►  Claude Desktop  ──►  you ask
```

---

## 1. Register an Entra (Azure AD) application

The MCP server authenticates as an application (service-to-service), not as you.

1. **Entra admin center → App registrations → New registration.** Name it e.g. `BC MCP Manufacturing`. Single tenant is fine.
2. **Certificates & secrets → New client secret.** Copy the **value** now (you can't see it again).
3. **API permissions → Add a permission → APIs my organization uses → Dynamics 365 Business Central →** add the **application** permission(s) your tenant uses for BC API access, then **Grant admin consent**.
4. Note the **Application (client) ID** and your **Directory (tenant) ID**.

## 2. Authorize the app inside Business Central

BC needs to know this app and map it to a user with the right permissions.

1. In BC, search **Microsoft Entra Applications** (a.k.a. *Azure Active Directory Applications*) → **New**.
2. **Client ID** = the application (client) ID from step 1. Set **State = Enabled**.
3. Assign **permission sets**. For a least-privilege setup, create a set with read on manufacturing data and execute on the `Shop Floor Actions` codeunit. For a quick demo, `D365 BUS FULL ACCESS` works — don't ship that.

## 3. Publish the AL extension

See [al-extension/README.md](../al-extension/README.md) for detail. In short:

1. Open `al-extension/` in VS Code (AL Language extension), download symbols against your sandbox.
2. **AL: Publish** (Ctrl+F5) to the **sandbox**.
3. The install codeunit registers the `ShopFloorActions` web service. Confirm under **Web Services**.
4. Sanity-check the API in a browser or REST client (with a bearer token):
   `GET https://api.businesscentral.dynamics.com/v2.0/{tenantId}/{environment}/api/gmsoft/manufacturing/v1.0/companies({id})/productionOrders`

## 4. Configure & build the MCP server

```bash
cd mcp-server
cp .env.example .env
# edit .env:
#   BC_TENANT_ID, BC_CLIENT_ID, BC_CLIENT_SECRET   (from step 1)
#   BC_ENVIRONMENT   (e.g. SANDBOX)
#   BC_COMPANY_NAME  (e.g. CRONUS)  — id is auto-resolved
npm install
npm run build
```

Smoke-test without an agent:

```bash
npx @modelcontextprotocol/inspector node dist/index.js
```

List the tools and call `get_work_center_load`. If you get rows back, auth and the BC endpoints are good.

## 5. Connect Claude Desktop

Add the server to Claude Desktop's config (full file in [examples/claude_desktop_config.json](../examples/claude_desktop_config.json)). On Windows it lives at
`%APPDATA%\Claude\claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "bc-manufacturing": {
      "command": "node",
      "args": ["C:/path/to/MCP-Manufacturing-Examples/mcp-server/dist/index.js"],
      "env": {
        "BC_TENANT_ID": "...",
        "BC_CLIENT_ID": "...",
        "BC_CLIENT_SECRET": "...",
        "BC_ENVIRONMENT": "SANDBOX",
        "BC_COMPANY_NAME": "CRONUS"
      }
    }
  }
}
```

Restart Claude Desktop. The hammer/tools icon should list the five tools. Now ask:

> Which machine is our bottleneck today?

See [prompts/shop-floor-prompts.md](../prompts/shop-floor-prompts.md) for more.

---

## Troubleshooting

| Symptom | Likely cause |
| --- | --- |
| `Token request failed (401/400)` | Wrong client id/secret/tenant, or admin consent not granted. |
| `Listing companies failed (401)` | App not authorized in BC (step 2) or missing permission set. |
| `API GET productionOrders failed (404)` | Extension not published, or publisher/group/version don't match `.env`. |
| `Action … failed (404)` | `ShopFloorActions` web service not registered — re-run the install or add it under Web Services. |
| Action returns `{ success: false, message: "…" }` | BC validation rejected it — the message is BC's own. Fix the data and retry. |
| Tools don't appear in Claude | Bad path in the config, or the server crashed on startup — check Claude's MCP logs / run `node dist/index.js` manually. |

## Other agents

The same stdio server works anywhere that speaks MCP. For HTTP-based hosts (Copilot Studio, Azure OpenAI assistants with MCP, custom apps), swap `StdioServerTransport` for the SDK's Streamable HTTP transport and host it behind your gateway — the tools and BC client are unchanged.
