# Walkthrough: the 10-second morning briefing

A worked example of the flow the article describes — the manual 40-minute round of screens replaced by one question. Output is illustrative (CRONUS-style data).

---

**You:**
> Give me the morning shop-floor briefing.

**Agent** (calls `get_shop_floor_briefing`):

> **Shop-floor briefing**
>
> **Bottleneck work centres (1)**
> - WC2 Assembly: 96% loaded
>
> **Overdue production orders (3)**
> - 1011001 (WC2) "Bicycle": 4 days late, 60% complete, status Released
> - 1011007 (WC1) "Front Wheel": 1 day late, 0% complete, status Firm Planned
> - 1011012 (WC3) "Chain Assy": 1 day late, 25% complete, status Released
>
> WC2 is your constraint today and it's carrying the oldest late order (1011001). I'd protect WC2's schedule and push 1011001 first.

---

**You:**
> 1011007 is firm planned and feeds WC2. Release it.

**Agent** (calls `release_production_order` with `productionOrderNo: "1011007"`):

> Released 1011007 to production — BC validated routing, components and costs. It's now competing for WC1 minutes; nothing blocked it.

---

**You:**
> Anything else late at WC2?

**Agent** (calls `list_production_orders` with `onlyOverdue: true, sourceNo: "WC2"`):

> Just 1011001 at WC2 (4 days late, 60% complete). Everything else at WC2 is on or ahead of schedule.

---

### What happened under the hood

| Step | Tool | BC call |
| --- | --- | --- |
| Briefing | `get_shop_floor_briefing` | `GET …/productionOrders?$filter=isOverdue eq true` + `…/workCenterLoads?$filter=isBottleneck eq true` |
| Release | `release_production_order` | `POST …/ODataV4/ShopFloorActions_ReleaseProductionOrder` |
| Late at WC2 | `list_production_orders` | `GET …/productionOrders?$filter=isOverdue eq true and sourceNo eq 'WC2'` |

The agent never saw a raw table or wrote a query by hand — `isOverdue`, `completionPct`, and `isBottleneck` were computed in AL, and the release went through BC's own validation.
