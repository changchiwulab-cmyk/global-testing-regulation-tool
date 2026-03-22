import type {
  Country,
  Domain,
  PaginatedRegulations,
  RegulationDetail,
  RegulationFilters,
  AIQueryRequest,
  AIQueryResponse,
  ComparisonMatrix,
  ReportGenerateRequest,
  ReportStatusResponse,
  MarketIntelligenceResponse,
  PlannerRequest,
  PlannerResponse,
} from "./types";

const BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";
const API = `${BASE}/api/v1`;

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

class ApiConnectionError extends Error {
  constructor(path: string, cause?: unknown) {
    super(`無法連接後端 API (${path})。請確認 backend 正在執行 (make backend)`);
    this.name = "ApiConnectionError";
    this.cause = cause;
  }
}

async function get<T>(path: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, { cache: "no-store" });
  } catch (err) {
    throw new ApiConnectionError(path, err);
  }
  if (!res.ok) throw new ApiError(res.status, `GET ${path} → ${res.status}`);
  return res.json() as Promise<T>;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch (err) {
    throw new ApiConnectionError(path, err);
  }
  if (!res.ok) throw new ApiError(res.status, `POST ${path} → ${res.status}`);
  return res.json() as Promise<T>;
}

// ─── Regulations ──────────────────────────────────────────────────────────────

export async function fetchRegulations(filters: RegulationFilters = {}): Promise<PaginatedRegulations> {
  const params = new URLSearchParams();
  if (filters.country)   params.set("country", filters.country);
  if (filters.domain)    params.set("domain", filters.domain);
  if (filters.search)    params.set("search", filters.search);
  if (filters.status)    params.set("status", filters.status);
  if (filters.mandatory !== undefined) params.set("mandatory", String(filters.mandatory));
  if (filters.page)      params.set("page", String(filters.page));
  if (filters.esg_only) params.set("esg_only", "true");
  const qs = params.toString();
  return get<PaginatedRegulations>(`/regulations${qs ? `?${qs}` : ""}`);
}

export async function fetchRegulation(id: number): Promise<RegulationDetail> {
  return get<RegulationDetail>(`/regulations/${id}`);
}

export async function fetchCountries(): Promise<Country[]> {
  return get<Country[]>("/regulations/countries");
}

export async function fetchDomains(): Promise<Domain[]> {
  return get<Domain[]>("/regulations/domains");
}

// ─── AI ───────────────────────────────────────────────────────────────────────

export async function askAI(req: AIQueryRequest): Promise<AIQueryResponse> {
  return post<AIQueryResponse>("/ai/query", req);
}

export async function fetchSuggestedQuestions(): Promise<string[]> {
  const r = await get<{ questions: string[] }>("/ai/suggested-questions");
  return r.questions;
}

// ─── Compare ──────────────────────────────────────────────────────────────────

export async function fetchComparisonMatrix(countries?: string[], domain?: string): Promise<ComparisonMatrix> {
  const params = new URLSearchParams();
  if (countries?.length) params.set("countries", countries.join(","));
  if (domain) params.set("domain", domain);
  const qs = params.toString();
  return get<ComparisonMatrix>(`/compare/matrix${qs ? `?${qs}` : ""}`);
}

// ─── Reports ──────────────────────────────────────────────────────────────────

export async function generateReport(req: ReportGenerateRequest): Promise<ReportStatusResponse> {
  return post<ReportStatusResponse>("/reports/generate", req);
}

export async function fetchReportStatus(jobId: string): Promise<ReportStatusResponse> {
  return get<ReportStatusResponse>(`/reports/status/${jobId}`);
}

export function reportDownloadUrl(jobId: string): string {
  return `${API}/reports/download/${jobId}`;
}

// ─── Market Intelligence ──────────────────────────────────────────────────────

export async function fetchMarketIntelligence(): Promise<MarketIntelligenceResponse> {
  return get<MarketIntelligenceResponse>('/market/intelligence');
}

// ─── Planner ──────────────────────────────────────────────────────────────────

export async function calculatePlan(req: PlannerRequest): Promise<PlannerResponse> {
  return post<PlannerResponse>('/planner/calculate', req);
}

export const exportPlanUrl = `${API}/planner/export`;
