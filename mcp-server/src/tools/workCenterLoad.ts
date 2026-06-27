import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BcClient } from "../bcClient.js";

/**
 * Tool: get_work_center_load
 * "Which machine is our bottleneck today?" -> { onlyBottlenecks: true }
 */
export function registerGetWorkCenterLoad(server: McpServer, bc: BcClient): void {
  server.tool(
    "get_work_center_load",
    "Get today's load per work centre (availableMinutes, neededMinutes, loadPct, isBottleneck). " +
      "Use onlyBottlenecks to surface the constraint(s) directly.",
    {
      onlyBottlenecks: z
        .boolean()
        .optional()
        .describe("Return only work centres flagged as bottlenecks (loadPct > 90%)."),
    },
    async ({ onlyBottlenecks }) => {
      const query = [
        onlyBottlenecks ? "$filter=isBottleneck eq true" : "",
        "$orderby=loadPct desc",
      ]
        .filter(Boolean)
        .join("&");

      const rows = await bc.apiGet("workCenterLoads", query);
      return {
        content: [
          {
            type: "text",
            text:
              rows.length === 0
                ? onlyBottlenecks
                  ? "No work centres are over the bottleneck threshold today."
                  : "No work-centre load data for today."
                : JSON.stringify(rows, null, 2),
          },
        ],
      };
    }
  );
}
