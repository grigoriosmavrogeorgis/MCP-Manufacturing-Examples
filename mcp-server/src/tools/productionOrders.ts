import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BcClient } from "../bcClient.js";

const odataString = (s: string) => s.replace(/'/g, "''");

/**
 * Tool: list_production_orders
 * "Show me the late orders for Work Center 2." -> { onlyOverdue: true, sourceNo: "WC2" }
 */
export function registerListProductionOrders(server: McpServer, bc: BcClient): void {
  server.tool(
    "list_production_orders",
    "List production orders with pre-computed signals (isOverdue, daysLate, completionPct). " +
      "Optionally filter to only overdue orders, by status, or by work centre / source no.",
    {
      onlyOverdue: z.boolean().optional().describe("Return only overdue orders."),
      status: z
        .string()
        .optional()
        .describe("Production order status, e.g. 'Released' or 'Firm Planned'."),
      sourceNo: z
        .string()
        .optional()
        .describe("Work centre / source no. to filter by, e.g. 'WC2'."),
      top: z
        .number()
        .int()
        .positive()
        .max(200)
        .optional()
        .describe("Maximum number of rows to return (default 50)."),
    },
    async ({ onlyOverdue, status, sourceNo, top }) => {
      const filters: string[] = [];
      if (onlyOverdue) filters.push("isOverdue eq true");
      if (status) filters.push(`status eq '${odataString(status)}'`);
      if (sourceNo) filters.push(`sourceNo eq '${odataString(sourceNo)}'`);

      const query = [
        filters.length ? `$filter=${filters.join(" and ")}` : "",
        `$top=${top ?? 50}`,
        "$orderby=dueDate",
      ]
        .filter(Boolean)
        .join("&");

      const rows = await bc.apiGet("productionOrders", query);
      return {
        content: [
          {
            type: "text",
            text:
              rows.length === 0
                ? "No matching production orders."
                : JSON.stringify(rows, null, 2),
          },
        ],
      };
    }
  );
}
