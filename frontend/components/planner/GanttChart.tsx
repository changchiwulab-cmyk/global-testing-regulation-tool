"use client";

import type { PlannerStrategy } from "@/lib/types";
import { DOMAIN_LABELS, formatDays, formatCurrency } from "@/lib/utils";

const DOMAIN_COLORS: Record<string, string> = {
  PRODUCT_SAFETY: "bg-blue-500",
  FOOD_MEDICAL:   "bg-green-500",
  ENV_CHEMICAL:   "bg-teal-500",
  COMPANY_REG:    "bg-purple-500",
};

const COUNTRY_FLAGS: Record<string, string> = {
  USA: "🇺🇸",
  EU:  "🇪🇺",
  JPN: "🇯🇵",
  CHN: "🇨🇳",
  TWN: "🇹🇼",
  VNM: "🇻🇳",
};

interface BarProps {
  strategy: PlannerStrategy;
  mode: "sequential" | "parallel";
}

function GanttBars({ strategy, mode }: BarProps) {
  const { items, total_days } = strategy;

  let cursor = 0;
  return (
    <div className="space-y-2">
      {items.map((item, i) => {
        const startDay = mode === "sequential" ? cursor : 0;
        const widthPct = total_days > 0 ? (item.days / total_days) * 100 : 0;
        const leftPct  = total_days > 0 ? (startDay / total_days) * 100 : 0;
        if (mode === "sequential") cursor += item.days;

        const domainLabel = DOMAIN_LABELS[item.domain]?.zh ?? item.domain;
        const flag = COUNTRY_FLAGS[item.country] ?? "🌍";
        const color = DOMAIN_COLORS[item.domain] ?? "bg-slate-400";

        return (
          <div key={i} className="flex items-center gap-3">
            {/* Row label */}
            <div className="w-48 flex-shrink-0 text-xs text-slate-600 text-right">
              {flag} <span className="font-medium">{item.country}</span>{" "}
              <span className="text-slate-400">· {domainLabel}</span>
            </div>

            {/* Timeline track */}
            <div className="relative flex-1 h-7 rounded bg-slate-100">
              <div
                className={`absolute top-0.5 bottom-0.5 rounded ${color} opacity-80 flex items-center px-2 overflow-hidden`}
                style={{ left: `${leftPct}%`, width: `${Math.max(widthPct, 2)}%` }}
              >
                <span className="text-xs text-white font-medium truncate">
                  {item.days}d
                </span>
              </div>
            </div>

            {/* Cost badge */}
            <div className="w-20 flex-shrink-0 text-xs text-slate-500 text-right">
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
    <div className="space-y-6">
      {/* Recommendation banner */}
      {savingsDays > 0 && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-5 py-3 flex items-center gap-3">
          <span className="text-xl">⚡</span>
          <span className="text-sm text-blue-800">
            <span className="font-semibold">建議並行策略</span>：可節省{" "}
            <span className="font-bold">{savingsDays} 天</span>，相較於循序執行
          </span>
          <span
            className={`ml-auto rounded-full px-3 py-0.5 text-xs font-semibold ${
              recommended === "parallel"
                ? "bg-blue-600 text-white"
                : "bg-amber-500 text-white"
            }`}
          >
            {recommended === "parallel" ? "並行（推薦）" : "循序（推薦）"}
          </span>
        </div>
      )}

      {/* Side-by-side summary */}
      <div className="grid sm:grid-cols-2 gap-4">
        {(["parallel", "sequential"] as const).map((mode) => {
          const s = mode === "parallel" ? parallel : sequential;
          const isRec = recommended === mode;
          return (
            <div
              key={mode}
              className={`rounded-2xl border p-5 shadow-sm ${
                isRec
                  ? "border-blue-300 bg-blue-50"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-slate-700">
                  {mode === "parallel" ? "⚡ 並行策略" : "🔁 循序策略"}
                </h3>
                {isRec && (
                  <span className="text-xs font-semibold text-blue-700 bg-blue-100 rounded-full px-2 py-0.5">
                    推薦
                  </span>
                )}
              </div>
              <div className="flex gap-6 text-sm mb-4">
                <div>
                  <div className="text-slate-400 text-xs">總時程</div>
                  <div className="font-bold text-slate-800">
                    {formatDays(s.total_days)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400 text-xs">預估費用</div>
                  <div className="font-bold text-slate-800">
                    {formatCurrency(s.total_cost)}
                  </div>
                </div>
              </div>
              <GanttBars strategy={s} mode={mode} />
            </div>
          );
        })}
      </div>

      {/* Color legend */}
      <div className="flex flex-wrap gap-3">
        {Object.entries(DOMAIN_LABELS).map(([code, info]) => (
          <span key={code} className="flex items-center gap-1.5 text-xs text-slate-600">
            <span className={`h-3 w-3 rounded-sm ${DOMAIN_COLORS[code] ?? "bg-slate-400"}`} />
            {info.zh}
          </span>
        ))}
      </div>
    </div>
  );
}
