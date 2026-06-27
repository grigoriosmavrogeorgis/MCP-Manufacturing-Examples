# Shop-floor prompts

Once the MCP server is connected, you talk to the floor in plain language. These are example prompts, the tool each one drives, and what a good answer looks like. Copy them, adapt the work-centre codes and order numbers to your data.

> The whole design goal: the planner asks a question, the agent picks a tool, BC does the manufacturing logic. No screens, no SQL.

---

## Daily briefing

**Prompt**
> Give me the morning shop-floor briefing.

**Tool:** `get_shop_floor_briefing`

**Good answer**
> **Bottlenecks (1):** WC2 Assembly — 96% loaded.
> **Overdue (3):** 1011001 (WC2) "Bicycle" — 4 days late, 60% complete; 1011007 (WC1) 1 day late, 0% complete; …
> Recommendation: WC2 is the constraint and is carrying the oldest late order — pull 1011001 forward there first.

This is the "40 minutes → 10 seconds" example from the article: one question, the whole picture.

---

## Find the bottleneck

**Prompt**
> Which machine is our bottleneck today?

**Tool:** `get_work_center_load` with `onlyBottlenecks: true`

**Good answer**
> WC2 (Assembly) at 96% is your bottleneck; nothing else is above 90%. Everything you schedule today competes for WC2 minutes.

Follow-ups that stay on the same tool:
> List every work centre by load, highest first.
> Is the paint line near capacity?

---

## Late orders for a work centre

**Prompt**
> Show me the late orders for Work Center 2.

**Tool:** `list_production_orders` with `onlyOverdue: true`, `sourceNo: "WC2"`

**Good answer**
> Two overdue at WC2: 1011001 "Bicycle" — 4 days late, 60% complete (Released); 1011009 "Frame" — 1 day late, 0% complete (Firm Planned).

Variations:
> What's overdue across the whole plant?  → `list_production_orders` `onlyOverdue: true`
> Show released orders due this week.       → `list_production_orders` `status: "Released"`
> How complete is order 1011001?            → `list_production_orders` then read `completionPct`

---

## Act: release an order

**Prompt**
> Release production order 1011009 to production.

**Tool:** `release_production_order` with `productionOrderNo: "1011009"`

**Good answer**
> Done — 1011009 is now **Released**. (BC ran its standard checks: routing, components and costs all validated.)

If validation fails, the agent reports BC's own message, e.g.:
> Couldn't release 1011009: "Routing No. must have a value in Prod. Order Line." Fix the routing, then try again.

---

## Act: advance status

**Prompt**
> Move order 1011001 from Released to Finished.

**Tool:** `change_production_order_status` with `fromStatus: "Released"`, `toStatus: "Finished"`

**Good answer**
> 1011001 is now **Finished**. Output and consumption are posted per your flushing setup.

---

## Tips for reliable behaviour

- **Be specific about the work centre / order number.** "WC2" beats "the assembly area" — it maps straight to a filter.
- **Read-then-act.** Ask the agent to *list* first, confirm the number, then *release*. Write tools change data.
- **Sandbox first.** Point the server at a sandbox while you learn the prompts.
- **Add a system instruction** if you use the API directly: *"You are a production planner's assistant. Prefer get_shop_floor_briefing for open-ended status questions. Always confirm an order number before calling a write tool."*
