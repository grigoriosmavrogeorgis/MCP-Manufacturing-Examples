import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BcClient } from "../bcClient.js";

interface ProductionOrder {
  number: string;
  description: string;
  sourceNo: string;
  status: string;
  dueDate: string;
  daysLate: number;
  completionPct: number;
  isOverdue: boolean;
}

interface WorkCenterLoad {
  number: string;
  name: string;
  loadPct: number;
  isBottleneck: boolean;
}

/**
 * Tool: get_shop_floor_briefing
 * "Give me the morning shop-floor briefing." One call, the whole picture —
 * the 40-minutes-to-10-seconds tool from the article.
 */
export function registerShopFloorBriefing(server: McpServer, bc: BcClient): void {
  server.tool(
    "get_shop_floor_briefing",
    "Produce a concise morning shop-floor briefing: overdue production orders and " +
      "today's bottleneck work centres, summarised. Use this for 'how does the floor look today?'.",
    {},
    async () => {
      const [overdue, bottlenecks] = await Promise.all([
        bc.apiGet<ProductionOrder>(
          "productionOrders",
          "$filter=isOverdue eq true&$orderby=daysLate desc&$top=25"
        ),
        bc.apiGet<WorkCenterLoad>(
          "workCenterLoads",
          "$filter=isBottleneck eq true&$orderby=loadPct desc"
        ),
      ]);

      const lines: string[] = [];
      lines.push("# Shop-floor briefing");
      lines.push("");

      lines.push(`## Bottleneck work centres (${bottlenecks.length})`);
      if (bottlenecks.length === 0) {
        lines.push("- None over the threshold today.");
      } else {
        for (const wc of bottlenecks) {
          lines.push(`- ${wc.number} ${wc.name}: ${wc.loadPct}% loaded`);
        }
      }
      lines.push("");

      lines.push(`## Overdue production orders (${overdue.length})`);
      if (overdue.length === 0) {
        lines.push("- Nothing overdue. Good morning.");
      } else {
        for (const po of overdue) {
          lines.push(
            `- ${po.number} (${po.sourceNo || "?"}) "${po.description}": ` +
              `${po.daysLate} day(s) late, ${po.completionPct}% complete, status ${po.status}`
          );
        }
      }

      return { content: [{ type: "text", text: lines.join("\n") }] };
    }
  );
}
