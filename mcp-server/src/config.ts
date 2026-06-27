import "dotenv/config";

/**
 * Strongly-typed configuration, read once from the environment (.env).
 * Throws early with a clear message if a required value is missing — better to
 * fail at startup than to hand the agent a half-configured server.
 */
export interface BcConfig {
  tenantId: string;
  clientId: string;
  clientSecret: string;
  environment: string;
  companyName?: string;
  companyId?: string;
  baseUrl: string;
  apiPublisher: string;
  apiGroup: string;
  apiVersion: string;
}

function required(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === "") {
    throw new Error(
      `Missing required environment variable ${name}. Copy .env.example to .env and fill it in.`
    );
  }
  return value.trim();
}

function optional(name: string, fallback: string): string {
  const value = process.env[name];
  return value && value.trim() !== "" ? value.trim() : fallback;
}

export function loadConfig(): BcConfig {
  return {
    tenantId: required("BC_TENANT_ID"),
    clientId: required("BC_CLIENT_ID"),
    clientSecret: required("BC_CLIENT_SECRET"),
    environment: required("BC_ENVIRONMENT"),
    companyName: process.env.BC_COMPANY_NAME?.trim() || undefined,
    companyId: process.env.BC_COMPANY_ID?.trim() || undefined,
    baseUrl: optional("BC_BASE_URL", "https://api.businesscentral.dynamics.com/v2.0"),
    apiPublisher: optional("BC_API_PUBLISHER", "gmsoft"),
    apiGroup: optional("BC_API_GROUP", "manufacturing"),
    apiVersion: optional("BC_API_VERSION", "v1.0"),
  };
}
