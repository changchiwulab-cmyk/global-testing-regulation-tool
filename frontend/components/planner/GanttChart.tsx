"use client";

import type { PlannerStrategy } from "@/lib/types";
import { DOMAIN_LABELS, formatDays, formatCurrency } from "@/lib/utils";

const DOMAIN_COLORS: Record<string, string> = {
  PRODUCT_SAFETY: "bg-[#0071e3]",
  FOOD_MEDICAL:   "bg-emerald-500",
  ENV_CHEMICAL:   "bg-teal-500",
  COMPANY_REG:    "bg-violet-500",
};

const COUNTRY_FLAGS: Record<string, string> = {
  USA: "🇺🇸", EU: "🇪🇺", JPN: "🇯🇵", CHN: "🇨🇳", TWN: "🇹🇼", VNM: "🇻🇳",
};

interface BarProps {
  strategy: PlannerStrategy;
  mode: "sequential" | "parallel";
}

function GanttBars({ strategy, mode }: BarProps) {
  const { items, total_days } = strategy;
  let cursor = 0;
  return (
    <div className="space-y-2.5">
      {items.map((item, i) => {
        const startDay = mode === "sequential" ? cursor : 0;
        const widthPct = total_days > 0 ? (item.days / total_days) * 100 : 0;
        const leftPct  = total_days > 0 ? (startDay / total_days) * 100 : 0;
        if (mode === "sequential") cursor += item.days;

        const domainLabel = DOMAIN_LABELS[item.domain]?.zh ?? item.domain;
        const flag = COUNTRY_FLAGS[item.country] ?? "🌍";
        const color = DOMAIN_COLORS[item.domain] ?? "bg-[#86868b]";

        return (
          <div key={i} className="flex items-center gap-3">
            <div className="w-44 flex-shrink-0 text-[12px] text-[#6e6e73] text-right">
              {flag} <span className="font-medium text-[#1d1d1f]">{item.country}</span>{" "}
              <span className="text-[#86868b]">· {domainLabel}</span>
            </div>
            <div className="relative flex-1 h-8 rounded-lg bg-[#f5f5f7]">
              <div
                className={`absolute top-0.5 bottom-0.5 rounded-md ${color} flex items-center px-2.5 overflow-hidden transition-all duration-500`}
                style={{ left: `${leftPct}%`, width: `${Math.max(widthPct, 3)}%` }}
              >
                <span className="text-[11px] text-white font-semibold truncate">{item.days}d</span>
              </div>
            </div>
            <div className="w-20 flex-shrink-0 text-[12px] text-[#86868b] text-right">
              {formatCurrency(item.cost)}
            </div>
          </div>
        );
      })}
    </div>
  );
}

interface Props {
  parallel: PlannerStrategy;
  sequential: PlannerStrategy;
  recommended: "parallel" | "sequential";
  savingsDays: number;
}

export function GanttChart({ parallel, sequential, recommended, savingsDays }: Props) {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Recommendation */}
      {savingsDays > 0 && (
        <div className="glass-card !border-[#0071e3]/20 bg-[#0071e3]/[0.03] px-7 py-5 flex items-center gap-3">
          <span className="text-[14px] text-[#0071e3]">
            <span className="font-semibold">建議並行策略</span>：可節省{" "}
            <span className="font-bold">{savingsDays} 天</span>
          </span>
          <span
            className={`ml-auto rounded-full px-4 py-1.5 text-[11px] font-semibold tracking-wide ${
              recommended === "parallel"
                ? "bg-[#0071e3] text-white"
                : "bg-[#1d1d1f] text-white"
            }`}
          >
            {recommended === "parallel" ? "並行（推薦）" : "循序（推薦）"}
          </span>
        </div>
      )}

      {/* Side-by-side */}
      <div className="grid sm:grid-cols-2 gap-5">
        {(["parallel", "sequential"] as const).map((mode) => {
          const s = mode === "parallel" ? parallel : sequential;
          const isRec = recommended === mode;
          return (
            <div key={mode} className={`glass-card p-7 ${isRec ? "!border-[#0071e3]/25 bg-[#0071e3]/[0.02]" : ""}`}>
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-[15px] font-semibold text-[#1d1d1f]">
                  {mode === "parallel" ? "並行策略" : "循序策略"}
                </h3>
                {isRec && (
                  <span className="text-[11px] font-semibold text-[#0071e3] bg-[#0071e3]/10 rounded-full px-3 py-1 tracking-wide">
                    推薦
                  </span>
                )}
              </div>
              <div className="flex gap-8 text-sm mb-6">
                <div>
                  <div className="text-[11px] text-[#86868b] uppercase tracking-[0.08em]">總時程</div>
                  <div className="font-bold text-[#1d1d1f] text-[20px] mt-1 tracking-tight">{formatDays(s.total_days)}</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#86868b] uppercase tracking-[0.08em]">預估費用</div>
                  <div className="font-bold text-[#1d1d1f] text-[20px] mt-1 tracking-tight">{formatCurrency(s.total_cost)}</div>
                </div>
              </div>
              <GanttBars strategy={s} mode={mode} />
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap justify-center gap-5">
        {Object.entries(DOMAIN_LABELS).map(([code, info]) => (
          <span key={code} className="flex items-center gap-2 text-[12px] text-[#6e6e73]">
            <span className={`h-3 w-3 rounded ${DOMAIN_COLORS[code] ?? "bg-[#86868b]"}`} />
            {info.zh}
          </span>
        ))}
      </div>
    </div>
  );
}
