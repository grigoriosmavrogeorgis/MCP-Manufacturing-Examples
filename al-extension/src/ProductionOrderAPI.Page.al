// =============================================================================
//  Production Order API page  (MCP Manufacturing Examples)
// -----------------------------------------------------------------------------
//  This is the "bridge" the article talks about. Instead of dumping raw rows for
//  the AI to reason over, we expose production orders with the *signals a planner
//  actually asks for* already computed in AL:
//      - isOverdue       : a decision, not a date comparison the model has to do
//      - completionPct   : finished vs planned quantity, rolled up from the lines
//      - daysLate        : how late, in calendar days
//
//  Endpoint (per company):
//    /api/gmsoft/manufacturing/v1.0/companies({id})/productionOrders
//
//  The agent can OData-filter it directly, e.g.:
//    ...productionOrders?$filter=isOverdue eq true and sourceNo eq 'WC2'
// =============================================================================
page 50400 "Production Order API"
{
    PageType = API;
    Caption = 'Production Orders (MCP)';
    APIPublisher = 'gmsoft';
    APIGroup = 'manufacturing';
    APIVersion = 'v1.0';
    EntityName = 'productionOrder';
    EntitySetName = 'productionOrders';
    SourceTable = "Production Order";
    ODataKeyFields = SystemId;
    DelayedInsert = true;
    Editable = false;
    Extensible = false;

    layout
    {
        area(Content)
        {
            repeater(records)
            {
                field(systemId; Rec.SystemId)
                {
                    Caption = 'SystemId';
                }
                field(number; Rec."No.")
                {
                    Caption = 'No.';
                }
                field(status; Rec.Status)
                {
                    Caption = 'Status';
                }
                field(description; Rec.Description)
                {
                    Caption = 'Description';
                }
                field(sourceNo; Rec."Source No.")
                {
                    Caption = 'Source No.';
                }
                field(quantity; Rec.Quantity)
                {
                    Caption = 'Quantity';
                }
                field(dueDate; Rec."Due Date")
                {
                    Caption = 'Due Date';
                }
                field(startingDate; Rec."Starting Date")
                {
                    Caption = 'Starting Date';
                }
                field(endingDate; Rec."Ending Date")
                {
                    Caption = 'Ending Date';
                }
                // --- pre-computed signals (the whole point) ---
                field(isOverdue; IsOverdue)
                {
                    Caption = 'Is Overdue';
                }
                field(daysLate; DaysLate)
                {
                    Caption = 'Days Late';
                }
                field(completionPct; CompletionPct)
                {
                    Caption = 'Completion %';
                }
            }
        }
    }

    var
        IsOverdue: Boolean;
        DaysLate: Integer;
        CompletionPct: Decimal;

    trigger OnAfterGetRecord()
    begin
        CalcSignals();
    end;

    local procedure CalcSignals()
    var
        ProdOrderLine: Record "Prod. Order Line";
        TotalQty: Decimal;
        FinishedQty: Decimal;
    begin
        // Overdue = has a due date, it is in the past, and the order isn't finished.
        IsOverdue := (Rec."Due Date" <> 0D) and (Rec."Due Date" < WorkDate()) and (Rec.Status <> Rec.Status::Finished);
        if IsOverdue then
            DaysLate := WorkDate() - Rec."Due Date"
        else
            DaysLate := 0;

        // Completion % rolled up from the order's lines (finished vs planned).
        ProdOrderLine.SetRange(Status, Rec.Status);
        ProdOrderLine.SetRange("Prod. Order No.", Rec."No.");
        if ProdOrderLine.FindSet() then
            repeat
                TotalQty += ProdOrderLine.Quantity;
                FinishedQty += ProdOrderLine."Finished Quantity";
            until ProdOrderLine.Next() = 0;

        if TotalQty <> 0 then
            CompletionPct := Round(FinishedQty / TotalQty * 100, 0.1)
        else
            CompletionPct := 0;
    end;
}
