#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { loadConfig } from "./config.js";
import { BcClient } from "./bcClient.js";
import { registerListProductionOrders } from "./tools/productionOrders.js";
import { registerGetWorkCenterLoad } from "./tools/workCenterLoad.js";
import { registerActionTools } from "./tools/actions.js";
import { registerShopFloorBriefing } from "./tools/briefing.js";

/**
 * Entry point. Wires the BC client and all tools into one MCP server speaking
 * over stdio — which is what desktop agents (e.g. Claude Desktop) launch and
 * talk to. Logs go to stderr so they never corrupt the stdio protocol.
 */
async function main(): Promise<void> {
  const config = loadConfig();
  const bc = new BcClient(config);

  const server = new McpServer({
    name: "bc-mcp-manufacturing",
    version: "1.0.0",
  });

  // Read tools
  registerListProductionOrders(server, bc);
  registerGetWorkCenterLoad(server, bc);
  registerShopFloorBriefing(server, bc);
  // Write tools (validated OData actions)
  registerActionTools(server, bc);

  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("bc-mcp-manufacturing MCP server running on stdio.");
}

main().catch((err) => {
  console.error("Fatal error starting bc-mcp-manufacturing:", err);
  process.exit(1);
});
