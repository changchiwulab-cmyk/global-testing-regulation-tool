"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { formatCurrency, formatDays, DOMAIN_LABELS } from "@/lib/utils";
import type { RegulationSummary } from "@/lib/types";

interface Props {
  regulation: RegulationSummary;
}

const COUNTRY_COLORS: Record<string, string> = {
  USA: "bg-blue-600",
  EU:  "bg-indigo-600",
  JPN: "bg-red-600",
  CHN: "bg-rose-700",
  TWN: "bg-emerald-600",
  VNM: "bg-red-700",
};

export function RegulationCard({ regulation: r }: Props) {
  const domain = DOMAIN_LABELS[r.domain_code];

  return (
    <Link
      href={`/regulations/${r.id}`}
      className="group block rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md hover:border-slate-300"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold text-white ${COUNTRY_COLORS[r.country_id] ?? "bg-slate-600"}`}>
              {r.country_id}
            </span>
            {r.certification_code && (
              <Badge variant="info">{r.certification_code}</Badge>
            )}
            {r.mandatory && (
              <Badge variant="danger">強制</Badge>
            )}
            {domain && (
              <Badge variant="outline">{domain.zh}</Badge>
            )}
            {r.esg_score != null && r.esg_score >= 3 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">
                🌱 ESG {r.esg_score}/5
              </span>
            )}
          </div>
          <h3 className="font-semibold text-slate-800 leading-snug group-hover:text-blue-600 transition-colors">
            {r.title_zh || r.title_en}
          </h3>
          {r.title_zh && r.title_en && (
            <p className="text-xs text-slate-400 mt-0.5">{r.title_en}</p>
          )}
        </div>
        <svg className="w-4 h-4 text-slate-300 group-hover:text-blue-400 flex-shrink-0 mt-1 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </div>

      <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-500">
        {r.issuing_body && (
          <span className="flex items-center gap-1">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16" />
            </svg>
            {r.issuing_body}
          </span>
        )}
        {r.typical_timeline_days != null && (
          <span className="flex items-center gap-1">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {formatDays(r.typical_timeline_days)}
          </span>
        )}
        {r.estimated_cost_usd != null && (
          <span className="flex items-center gap-1">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
            </svg>
            {formatCurrency(r.estimated_cost_usd)}
          </span>
        )}
      </div>
    </Link>
  );
}
