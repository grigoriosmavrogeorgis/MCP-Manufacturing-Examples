// =============================================================================
//  Work Centre Load API page  (MCP Manufacturing Examples)
// -----------------------------------------------------------------------------
//  Answers "which machine is our bottleneck today?" without the agent having to
//  understand BC's capacity model. For each work centre we compute, for WorkDate:
//      - availableMinutes : effective capacity from the capacity calendar
//      - neededMinutes    : allocated time from released production orders
//      - loadPct          : needed / available * 100
//      - isBottleneck     : loadPct > the threshold (default 90%)
//
//  Endpoint (per company):
//    /api/gmsoft/manufacturing/v1.0/companies({id})/workCenterLoads
//
//  NOTE (example code): capacity here is read at the work-centre level from
//  "Calendar Entry". If your capacity is defined on the machine centres under a
//  work centre, aggregate those instead. Units follow each centre's Unit of
//  Measure (usually minutes) — verify against your setup. Computed for WorkDate.
// =============================================================================
page 50401 "Work Center Load API"
{
    PageType = API;
    Caption = 'Work Centre Load (MCP)';
    APIPublisher = 'gmsoft';
    APIGroup = 'manufacturing';
    APIVersion = 'v1.0';
    EntityName = 'workCenterLoad';
    EntitySetName = 'workCenterLoads';
    SourceTable = "Work Center";
    ODataKeyFields = SystemId;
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
                field(name; Rec.Name)
                {
                    Caption = 'Name';
                }
                field(workCenterGroupCode; Rec."Work Center Group Code")
                {
                    Caption = 'Work Center Group Code';
                }
                field(loadDate; LoadDate)
                {
                    Caption = 'Load Date';
                }
                field(availableMinutes; AvailableMinutes)
                {
                    Caption = 'Available Minutes';
                }
                field(neededMinutes; NeededMinutes)
                {
                    Caption = 'Needed Minutes';
                }
                field(loadPct; LoadPct)
                {
                    Caption = 'Load %';
                }
                field(isBottleneck; IsBottleneck)
                {
                    Caption = 'Is Bottleneck';
                }
            }
        }
    }

    var
        LoadDate: Date;
        AvailableMinutes: Decimal;
        NeededMinutes: Decimal;
        LoadPct: Decimal;
        IsBottleneck: Boolean;
        BottleneckThreshold: Decimal;

    trigger OnOpenPage()
    begin
        BottleneckThreshold := 90; // a work centre over 90% loaded is a bottleneck candidate
    end;

    trigger OnAfterGetRecord()
    begin
        CalcLoad();
    end;

    local procedure CalcLoad()
    var
        CalendarEntry: Record "Calendar Entry";
        CapacityNeed: Record "Prod. Order Capacity Need";
    begin
        LoadDate := WorkDate();

        // Available: effective capacity for this work centre on the load date.
        AvailableMinutes := 0;
        CalendarEntry.SetRange("Capacity Type", CalendarEntry."Capacity Type"::"Work Center");
        CalendarEntry.SetRange("No.", Rec."No.");
        CalendarEntry.SetRange(Date, LoadDate);
        if CalendarEntry.FindSet() then
            repeat
                AvailableMinutes += CalendarEntry."Capacity (Effective)";
            until CalendarEntry.Next() = 0;

        // Needed: allocated time from released production orders on the load date.
        NeededMinutes := 0;
        CapacityNeed.SetRange(Status, CapacityNeed.Status::Released);
        CapacityNeed.SetRange("Work Center No.", Rec."No.");
        CapacityNeed.SetRange(Date, LoadDate);
        if CapacityNeed.FindSet() then
            repeat
                NeededMinutes += CapacityNeed."Allocated Time";
            until CapacityNeed.Next() = 0;

        if AvailableMinutes <> 0 then
            LoadPct := Round(NeededMinutes / AvailableMinutes * 100, 0.1)
        else
            LoadPct := 0;

        IsBottleneck := LoadPct > BottleneckThreshold;
    end;
}
