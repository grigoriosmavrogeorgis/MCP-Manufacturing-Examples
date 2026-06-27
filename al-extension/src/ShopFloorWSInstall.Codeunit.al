// =============================================================================
//  Install codeunit  (MCP Manufacturing Examples)
// -----------------------------------------------------------------------------
//  Publishes the "Shop Floor Actions" codeunit as a web service on install, so
//  the OData action endpoint exists without anyone hand-registering it under
//  Web Services. Re-runnable and safe (it only inserts if missing).
//
//  Resulting endpoint base:
//    {bcODataUrl}/ODataV4/ShopFloorActions_ReleaseProductionOrder?company={name}
// =============================================================================
codeunit 50403 "Shop Floor WS Install"
{
    Subtype = Install;

    trigger OnInstallAppPerCompany()
    begin
        RegisterWebService();
    end;

    procedure RegisterWebService()
    var
        TenantWebService: Record "Tenant Web Service";
        ServiceNameTok: Label 'ShopFloorActions', Locked = true;
    begin
        if TenantWebService.Get(TenantWebService."Object Type"::Codeunit, ServiceNameTok) then
            exit;

        TenantWebService.Init();
        TenantWebService."Object Type" := TenantWebService."Object Type"::Codeunit;
        TenantWebService."Object ID" := Codeunit::"Shop Floor Actions";
        TenantWebService."Service Name" := ServiceNameTok;
        TenantWebService.Published := true;
        TenantWebService.Insert(true);
    end;
}
