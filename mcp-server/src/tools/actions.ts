import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BcClient } from "../bcClient.js";

/**
 * Write tools. These call OData actions on the published "ShopFloorActions"
 * codeunit, so BC's own validation runs. Each returns the JSON envelope from AL
 * ({ success, message, ... }) so the agent can explain the outcome.
 */
export function registerActionTools(server: McpServer, bc: BcClient): void {
  server.tool(
    "release_production_order",
    "Release a Firm Planned production order to Released. Runs standard BC validation; " +
      "returns { success, message, productionOrderNo, newStatus }.",
    {
      productionOrderNo: z
        .string()
        .describe("The production order number to release, e.g. '1011001'."),
    },
    async ({ productionOrderNo }) => {
      const result = await bc.callAction("ReleaseProductionOrder", { productionOrderNo });
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
  );

  server.tool(
    "change_production_order_status",
    "Change a production order's status (e.g. 'Firm Planned' -> 'Released', or 'Released' -> 'Finished'). " +
      "Runs standard BC validation; returns the JSON result envelope.",
    {
      productionOrderNo: z.string().describe("The production order number."),
      fromStatus: z
        .enum(["Simulated", "Planned", "Firm Planned", "Released", "Finished"])
        .describe("Current status, used to locate the order."),
      toStatus: z
        .enum(["Simulated", "Planned", "Firm Planned", "Released", "Finished"])
        .describe("Target status."),
    },
    async ({ productionOrderNo, fromStatus, toStatus }) => {
      const result = await bc.callAction("ChangeProductionOrderStatus", {
        productionOrderNo,
        fromStatus,
        toStatus,
      });
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
  );
}
