// ─── Reference data ───────────────────────────────────────────────────────────

export interface Country {
  id: string;           // e.g. "USA", "EU", "JPN", "CHN"
  name_en: string;
  name_zh: string;
  flag_emoji: string;
  region: string;
  currency: string;
}

export interface Domain {
  id: number;
  code: string;         // "PRODUCT_SAFETY" | "FOOD_MEDICAL" | "ENV_CHEMICAL" | "COMPANY_REG"
  name_en: string;
  name_zh: string;
  description: string;
  icon: string;
}

// ─── Regulation ───────────────────────────────────────────────────────────────

export type RegulationStatus = "active" | "draft" | "superseded";

export interface RegulationSummary {
  id: number;
  title_en: string;
  title_zh: string;
  regulation_code: string | null;
  certification_code: string | null;
  country_id: string;
  domain_code: string;
  status: RegulationStatus;
  mandatory: boolean;
  typical_timeline_days: number | null;
  estimated_cost_usd: number | null;
  issuing_body: string | null;
  official_url: string | null;
  esg_score?: number | null;
}

export interface RegulationDetail extends RegulationSummary {
  summary_en: string | null;
  summary_zh: string | null;
  requirements_en: string | null;
  requirements_zh: string | null;
  testing_procedure: string | null;
  renewal_period_months: number | null;
  required_documents: string[];
  non_compliance_penalty: string | null;
  data_source: string | null;
  last_verified_date: string | null;
  pinecone_id: string | null;
  created_at: string;
  updated_at: string;
  carbon_requirement?: string | null;
  esg_score?: number | null;
  renewable_energy_target?: string | null;
  esg_tags?: string[];
}

export interface PaginatedRegulations {
  items: RegulationSummary[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

// ─── AI / RAG ─────────────────────────────────────────────────────────────────

export interface RegulationSource {
  regulation_id: number;
  title_en: string;
  country_id: string;
  domain_code: string;
  regulation_code: string | null;
}

export interface AIQueryRequest {
  question: string;
  session_id?: string;
  country_filter?: string[];   // backend accepts string[]
  domain_filter?: string[];
}

export interface AIQueryResponse {
  answer: string;
  sources: RegulationSource[];
  session_id: string;
  tokens_used: number;
}

// ─── Comparison ───────────────────────────────────────────────────────────────

export type ComplexityLevel = "low" | "medium" | "high";

export interface DomainCell {
  regulation_count: number;
  certifications: string[];
  avg_timeline_days: number | null;
  avg_cost_usd: number | null;
  complexity: ComplexityLevel;
  mandatory_count: number;
}

export interface CountryRow {
  country_id: string;
  country_name_en: string;
  country_name_zh: string;
  flag_emoji: string;
  domains: Record<string, DomainCell>;
}

export interface ComparisonMatrix {
  countries: CountryRow[];
  domains: string[];
  generated_at: string;
}

// ─── Reports ──────────────────────────────────────────────────────────────────

export type ReportFormat = "pdf" | "excel";
export type ReportStatus = "pending" | "generating" | "ready" | "error";

export interface ReportGenerateRequest {
  countries: string[];
  domains: string[];
  format: ReportFormat;
  title?: string;
}

export interface ReportStatusResponse {
  job_id: string;
  status: ReportStatus;
  format: ReportFormat;
  download_url: string | null;
  error_message: string | null;
  created_at: string;
}

// ─── Filter state ─────────────────────────────────────────────────────────────

export interface RegulationFilters {
  country?: string;
  domain?: string;
  search?: string;
  status?: RegulationStatus;
  mandatory?: boolean;
  page?: number;
  esg_only?: boolean;
}

// ─── Market Intelligence ──────────────────────────────────────────────────────

export interface MarketCountry {
  id: string;
  name_zh: string;
  market_size_usd_b: number;
  cagr_pct: number;
  year: number;
  drivers: string[];
  challenges: string[];
  opportunities: string[];
}

export interface MarketIntelligenceResponse {
  countries: MarketCountry[];
}

// ─── Planner ──────────────────────────────────────────────────────────────────

export interface PlannerItem {
  country: string;
  domain: string;
  days: number;
  cost: number;
}

export interface PlannerStrategy {
  total_days: number;
  total_cost: number;
  items: PlannerItem[];
}

export interface PlannerRequest {
  countries: string[];
  domains: string[];
}

export interface PlannerResponse {
  parallel: PlannerStrategy;
  sequential: PlannerStrategy;
  recommended: 'parallel' | 'sequential';
  savings_days: number;
}
