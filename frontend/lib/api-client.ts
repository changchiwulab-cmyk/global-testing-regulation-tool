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

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${API}${path}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`GET ${path} → ${res.status}`);
  return res.json() as Promise<T>;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`POST ${path} → ${res.status}`);
  return res.json() as Promise<T>;
}

// ─── Regulations ──────────────────────────────────────────────────────────────

export function fetchRegulations(filters: RegulationFilters = {}): Promise<PaginatedRegulations> {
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

export function fetchRegulation(id: number): Promise<RegulationDetail> {
  return get<RegulationDetail>(`/regulations/${id}`);
}

export function fetchCountries(): Promise<Country[]> {
  return get<Country[]>("/regulations/countries");
}

export function fetchDomains(): Promise<Domain[]> {
  return get<Domain[]>("/regulations/domains");
}

// ─── AI ───────────────────────────────────────────────────────────────────────

export function askAI(req: AIQueryRequest): Promise<AIQueryResponse> {
  return post<AIQueryResponse>("/ai/query", req);
}

export function fetchSuggestedQuestions(): Promise<string[]> {
  return get<{ questions: string[] }>("/ai/suggested-questions")
    .then((r) => r.questions);
}

// ─── Compare ──────────────────────────────────────────────────────────────────

export function fetchComparisonMatrix(countries?: string[], domain?: string): Promise<ComparisonMatrix> {
  const params = new URLSearchParams();
  if (countries?.length) params.set("countries", countries.join(","));
  if (domain) params.set("domain", domain);
  const qs = params.toString();
  return get<ComparisonMatrix>(`/compare/matrix${qs ? `?${qs}` : ""}`);
}

// ─── Reports ──────────────────────────────────────────────────────────────────

export function generateReport(req: ReportGenerateRequest): Promise<ReportStatusResponse> {
  return post<ReportStatusResponse>("/reports/generate", req);
}

export function fetchReportStatus(jobId: string): Promise<ReportStatusResponse> {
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
