import { BcConfig } from "./config.js";

/**
 * Minimal Business Central client for the MCP server.
 *
 * - OAuth2 client-credentials flow against Entra (Azure AD), token cached until
 *   shortly before expiry.
 * - Helpers for the custom API (read) and for OData V4 unbound actions (write).
 *
 * Uses the global `fetch` (Node 18+). No extra HTTP dependency on purpose — this
 * is example code meant to be easy to read.
 */
export class BcClient {
  private token?: { value: string; expiresAt: number };
  private resolvedCompany?: { id: string; name: string };

  constructor(private readonly cfg: BcConfig) {}

  // --- auth ----------------------------------------------------------------

  private async getToken(): Promise<string> {
    const now = Date.now();
    if (this.token && this.token.expiresAt > now + 60_000) {
      return this.token.value;
    }

    const url = `https://login.microsoftonline.com/${this.cfg.tenantId}/oauth2/v2.0/token`;
    const body = new URLSearchParams({
      grant_type: "client_credentials",
      client_id: this.cfg.clientId,
      client_secret: this.cfg.clientSecret,
      scope: "https://api.businesscentral.dynamics.com/.default",
    });

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    if (!res.ok) {
      throw new Error(`Token request failed (${res.status}): ${await res.text()}`);
    }
    const json = (await res.json()) as { access_token: string; expires_in: number };
    this.token = {
      value: json.access_token,
      expiresAt: now + json.expires_in * 1000,
    };
    return this.token.value;
  }

  private async authHeaders(): Promise<Record<string, string>> {
    return {
      Authorization: `Bearer ${await this.getToken()}`,
      Accept: "application/json",
    };
  }

  // --- company resolution --------------------------------------------------

  private get envRoot(): string {
    return `${this.cfg.baseUrl}/${this.cfg.tenantId}/${this.cfg.environment}`;
  }

  /** Resolve { id, name } for the configured company, caching the result. */
  async getCompany(): Promise<{ id: string; name: string }> {
    if (this.resolvedCompany) return this.resolvedCompany;

    if (this.cfg.companyId && this.cfg.companyName) {
      this.resolvedCompany = { id: this.cfg.companyId, name: this.cfg.companyName };
      return this.resolvedCompany;
    }

    const res = await fetch(`${this.envRoot}/api/v2.0/companies`, {
      headers: await this.authHeaders(),
    });
    if (!res.ok) {
      throw new Error(`Listing companies failed (${res.status}): ${await res.text()}`);
    }
    const json = (await res.json()) as { value: Array<{ id: string; name: string }> };
    const companies = json.value ?? [];
    if (companies.length === 0) throw new Error("No companies returned by Business Central.");

    let match = companies[0];
    if (this.cfg.companyId) {
      match = companies.find((c) => c.id === this.cfg.companyId) ?? match;
    } else if (this.cfg.companyName) {
      match =
        companies.find(
          (c) => c.name.toLowerCase() === this.cfg.companyName!.toLowerCase()
        ) ?? match;
    }
    this.resolvedCompany = { id: match.id, name: match.name };
    return this.resolvedCompany;
  }

  // --- custom API (read) ---------------------------------------------------

  /**
   * GET against our custom API, e.g. apiGet("productionOrders", "$filter=isOverdue eq true").
   * Returns the parsed `value` array.
   */
  async apiGet<T = unknown>(entitySet: string, query?: string): Promise<T[]> {
    const company = await this.getCompany();
    const apiBase =
      `${this.envRoot}/api/${this.cfg.apiPublisher}/${this.cfg.apiGroup}/${this.cfg.apiVersion}` +
      `/companies(${company.id})/${entitySet}`;
    const url = query ? `${apiBase}?${query}` : apiBase;

    const res = await fetch(url, { headers: await this.authHeaders() });
    if (!res.ok) {
      throw new Error(`API GET ${entitySet} failed (${res.status}): ${await res.text()}`);
    }
    const json = (await res.json()) as { value: T[] };
    return json.value ?? [];
  }

  // --- OData V4 unbound actions (write) ------------------------------------

  /**
   * POST an OData unbound action published from the "ShopFloorActions" codeunit,
   * e.g. callAction("ReleaseProductionOrder", { productionOrderNo: "1011001" }).
   */
  async callAction(method: string, payload: Record<string, unknown>): Promise<unknown> {
    const company = await this.getCompany();
    const url =
      `${this.envRoot}/ODataV4/ShopFloorActions_${method}` +
      `?company=${encodeURIComponent(company.name)}`;

    const res = await fetch(url, {
      method: "POST",
      headers: {
        ...(await this.authHeaders()),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error(`Action ${method} failed (${res.status}): ${await res.text()}`);
    }
    // BC wraps a codeunit's text return value as { "value": "<json string>" }.
    const json = (await res.json()) as { value?: string };
    if (typeof json.value === "string") {
      try {
        return JSON.parse(json.value);
      } catch {
        return { raw: json.value };
      }
    }
    return json;
  }
}
