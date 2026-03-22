"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { formatCurrency, formatDays, DOMAIN_LABELS } from "@/lib/utils";
import type { RegulationSummary } from "@/lib/types";

interface Props {
  regulation: RegulationSummary;
}

export function RegulationCard({ regulation: r }: Props) {
  const domain = DOMAIN_LABELS[r.domain_code];

  return (
    <Link
      href={`/regulations/${r.id}`}
      className="glass-card group block p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
            <Badge variant="info">{r.country_id}</Badge>
            {r.certification_code && <Badge variant="default">{r.certification_code}</Badge>}
            {r.mandatory && <Badge variant="danger">強制</Badge>}
            {domain && <Badge variant="outline">{domain.zh}</Badge>}
            {r.esg_score != null && r.esg_score >= 3 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-0.5 text-[11px] font-medium text-green-700">
                ESG {r.esg_score}/5
              </span>
            )}
          </div>
          <h3 className="font-semibold text-[15px] text-[#1d1d1f] leading-snug group-hover:text-[#0071e3] transition-colors duration-300">
            {r.title_zh || r.title_en}
          </h3>
          {r.title_zh && r.title_en && (
            <p className="text-[12px] text-[#86868b] mt-1">{r.title_en}</p>
          )}
        </div>
        <svg className="w-4 h-4 text-[#c7c7cc] group-hover:text-[#0071e3] flex-shrink-0 mt-1.5 transition-all duration-300 group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </div>

      <div className="mt-3.5 flex flex-wrap gap-4 text-[13px] text-[#86868b]">
        {r.issuing_body && <span>{r.issuing_body}</span>}
        {r.typical_timeline_days != null && <span>{formatDays(r.typical_timeline_days)}</span>}
        {r.estimated_cost_usd != null && <span>{formatCurrency(r.estimated_cost_usd)}</span>}
      </div>
    </Link>
  );
}
