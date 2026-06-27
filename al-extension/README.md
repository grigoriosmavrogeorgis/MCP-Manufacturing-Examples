# AL extension — the BC bridge

This is the half that lives **inside Business Central**. It exposes manufacturing data to AI agents the way a planner thinks about it, and lets the agent act through validated OData actions.

Object ID range: **50400–50499**. Target: **BC v27+** (`platform`/`application` 28.0.0.0, runtime 14.0).

## Objects

| Object | ID | Type | Purpose |
| --- | --- | --- | --- |
| `Production Order API` | 50400 | API page | Production orders + computed `isOverdue`, `daysLate`, `completionPct` |
| `Work Center Load API` | 50401 | API page | Per-work-centre `availableMinutes`, `neededMinutes`, `loadPct`, `isBottleneck` (for `WorkDate`) |
| `Shop Floor Actions` | 50402 | Codeunit | OData actions: `ReleaseProductionOrder`, `ChangeProductionOrderStatus` |
| `Shop Floor WS Install` | 50403 | Install codeunit | Publishes 50402 as the `ShopFloorActions` web service on install |

## Endpoints exposed

API (read) — replace `{base}` with your environment's API root and `{id}` with the company id:

```
GET {base}/api/gmsoft/manufacturing/v1.0/companies({id})/productionOrders
GET {base}/api/gmsoft/manufacturing/v1.0/companies({id})/workCenterLoads
```

OData filtering works directly, e.g. the agent can ask for "late orders for Work Center 2":

```
.../productionOrders?$filter=isOverdue eq true and sourceNo eq 'WC2'
.../workCenterLoads?$filter=isBottleneck eq true
```

Actions (write) — OData V4 unbound actions on the published codeunit:

```
POST {odataBase}/ODataV4/ShopFloorActions_ReleaseProductionOrder?company={name}
Body: { "productionOrderNo": "1011001" }

POST {odataBase}/ODataV4/ShopFloorActions_ChangeProductionOrderStatus?company={name}
Body: { "productionOrderNo": "1011001", "fromStatus": "Firm Planned", "toStatus": "Released" }
```

Each action returns a JSON envelope, e.g. `{"success":true,"message":"Production order 1011001 released to production.","productionOrderNo":"1011001","newStatus":"Released"}`.

## Build & publish

1. Open this `al-extension/` folder in VS Code with the **AL Language** extension.
2. Get symbols (`AL: Download Symbols`) against your sandbox.
3. Confirm `app.json` `idRanges` don't clash with existing extensions (default 50400–50499).
4. **AL: Publish** (Ctrl+F5) to a **sandbox**. The install codeunit registers the web service automatically.
5. Verify under **Web Services** that `ShopFloorActions` is listed and published.

## Version notes / caveats (it's example code)

- **Status change signature.** `Shop Floor Actions` calls `Codeunit "Prod. Order Status Management".ChangeProdOrderStatus(ProdOrder, NewStatus, WorkDate(), false)`. Verify this matches your version's symbols; older builds expose a slightly different signature.
- **Work-centre capacity.** `Work Center Load API` reads available capacity from `Calendar Entry` at the *work-centre* level. If your capacity sits on the **machine centres** beneath a work centre, aggregate those instead. Units follow each centre's Unit of Measure (usually minutes).
- **`WorkDate()` vs Today.** Signals are computed for the session `WorkDate()`. Swap to `Today` if you prefer wall-clock.
- **Permissions.** Grant the integration/service user read on manufacturing data and execute on the codeunit. For production, scope a dedicated permission set.

See the repo root [README](../README.md) and [docs/setup.md](../docs/setup.md) for the end-to-end picture.
