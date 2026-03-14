"use client";

import type { MarketCountry } from "@/lib/types";

const FLAG: Record<string, string> = {
  USA: "🇺🇸",
  EU:  "🇪🇺",
  JPN: "🇯🇵",
  CHN: "🇨🇳",
  TWN: "🇹🇼",
  VNM: "🇻🇳",
};

interface Props {
  countries: MarketCountry[];
  selected: string | null;
  onSelect: (id: string) => void;
}

export function MarketCards({ countries, selected, onSelect }: Props) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      {countries.map((c) => (
        <button
          key={c.id}
          onClick={() => onSelect(selected === c.id ? "" : c.id)}
          className={`rounded-2xl border p-4 text-left transition shadow-sm hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-300 ${
            selected === c.id
              ? "border-blue-500 bg-blue-50 ring-1 ring-blue-500"
              : "border-slate-200 bg-white hover:border-slate-300"
          }`}
        >
          <div className="text-2xl mb-2">{FLAG[c.id] ?? "🌍"}</div>
          <div className="text-sm font-semibold text-slate-700 truncate">{c.name_zh}</div>
          <div className="mt-2 text-xl font-bold text-slate-900">
            ${c.market_size_usd_b.toFixed(1)}B
          </div>
          <div className="text-xs text-slate-400">市場規模 ({c.year})</div>
          <div
            className={`mt-1 text-sm font-semibold ${
              c.cagr_pct >= 0 ? "text-green-600" : "text-red-600"
            }`}
          >
            {c.cagr_pct >= 0 ? "+" : ""}
            {c.cagr_pct.toFixed(1)}% CAGR
          </div>
        </button>
      ))}
    </div>
  );
}
