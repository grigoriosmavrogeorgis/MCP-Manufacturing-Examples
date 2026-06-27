// =============================================================================
//  Shop Floor Actions  (MCP Manufacturing Examples)
// -----------------------------------------------------------------------------
//  Lets the AI *act*, not just read — but only through BC's own validation.
//  Exposed as OData unbound actions (web service "ShopFloorActions"):
//
//    POST .../ODataV4/ShopFloorActions_ReleaseProductionOrder?company=...
//         { "productionOrderNo": "1011001" }
//
//  Every method returns a small JSON envelope { success, message, ... } so the
//  agent can read back what happened in plain language instead of guessing from
//  an HTTP status code. Status changes go through the standard status-management
//  codeunit, so all the usual checks (no missing routing, costs, etc.) still run.
// =============================================================================
codeunit 50402 "Shop Floor Actions"
{
    /// <summary>
    /// Release a Firm Planned production order to Released.
    /// </summary>
    [ServiceEnabled]
    procedure ReleaseProductionOrder(productionOrderNo: Code[20]): Text
    var
        ProdOrder: Record "Production Order";
    begin
        if not ProdOrder.Get(ProdOrder.Status::"Firm Planned", productionOrderNo) then
            exit(BuildResult(false, StrSubstNo('No firm planned production order %1 was found.', productionOrderNo), productionOrderNo, ''));

        if TryChangeStatus(ProdOrder, "Production Order Status"::Released) then
            exit(BuildResult(true, StrSubstNo('Production order %1 released to production.', productionOrderNo), productionOrderNo, 'Released'));

        exit(BuildResult(false, GetLastErrorText(), productionOrderNo, ''));
    end;

    /// <summary>
    /// Change a production order from one status to another (e.g. Firm Planned -> Released,
    /// or Released -> Finished). fromStatus is used to locate the order; toStatus is the target.
    /// Accepts: Simulated, Planned, "Firm Planned", Released, Finished.
    /// </summary>
    [ServiceEnabled]
    procedure ChangeProductionOrderStatus(productionOrderNo: Code[20]; fromStatus: Text; toStatus: Text): Text
    var
        ProdOrder: Record "Production Order";
        FromStatusEnum: Enum "Production Order Status";
        ToStatusEnum: Enum "Production Order Status";
    begin
        if not TryParseStatus(fromStatus, FromStatusEnum) then
            exit(BuildResult(false, StrSubstNo('Unknown fromStatus ''%1''.', fromStatus), productionOrderNo, ''));
        if not TryParseStatus(toStatus, ToStatusEnum) then
            exit(BuildResult(false, StrSubstNo('Unknown toStatus ''%1''.', toStatus), productionOrderNo, ''));

        if not ProdOrder.Get(FromStatusEnum, productionOrderNo) then
            exit(BuildResult(false, StrSubstNo('No %1 production order %2 was found.', fromStatus, productionOrderNo), productionOrderNo, ''));

        if TryChangeStatus(ProdOrder, ToStatusEnum) then
            exit(BuildResult(true, StrSubstNo('Production order %1 moved to %2.', productionOrderNo, toStatus), productionOrderNo, Format(ToStatusEnum)));

        exit(BuildResult(false, GetLastErrorText(), productionOrderNo, ''));
    end;

    // --- helpers -------------------------------------------------------------

    [TryFunction]
    local procedure TryChangeStatus(var ProdOrder: Record "Production Order"; NewStatus: Enum "Production Order Status")
    var
        StatusMgt: Codeunit "Prod. Order Status Management";
    begin
        // NOTE: verify this signature against your BC version's symbols. In v27 the
        // public method is ChangeProdOrderStatus(ProdOrder, NewStatus, PostingDate, UpdateUnitCost).
        StatusMgt.ChangeProdOrderStatus(ProdOrder, NewStatus, WorkDate(), false);
    end;

    [TryFunction]
    local procedure TryParseStatus(Input: Text; var Result: Enum "Production Order Status")
    begin
        Result := Enum::"Production Order Status".FromInteger(
            Enum::"Production Order Status".Ordinals().Get(
                Enum::"Production Order Status".Names().IndexOf(Input.Trim())));
    end;

    local procedure BuildResult(Success: Boolean; Message: Text; OrderNo: Code[20]; NewStatus: Text): Text
    var
        ResultJson: JsonObject;
        ResultText: Text;
    begin
        ResultJson.Add('success', Success);
        ResultJson.Add('message', Message);
        ResultJson.Add('productionOrderNo', OrderNo);
        if NewStatus <> '' then
            ResultJson.Add('newStatus', NewStatus);
        ResultJson.WriteTo(ResultText);
        exit(ResultText);
    end;
}
