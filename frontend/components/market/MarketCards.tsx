"use client";

import type { MarketCountry } from "@/lib/types";

const FLAG: Record<string, string> = {
  USA: "🇺🇸", EU: "🇪🇺", JPN: "🇯🇵", CHN: "🇨🇳", TWN: "🇹🇼", VNM: "🇻🇳",
};

interface Props {
  countries: MarketCountry[];
  selected: string | null;
  onSelect: (id: string) => void;
}

export function MarketCards({ countries, selected, onSelect }: Props) {
  return (
    <div className="stagger grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      {countries.map((c) => (
        <button
          key={c.id}
          onClick={() => onSelect(selected === c.id ? "" : c.id)}
          className={`glass-card p-5 text-left focus:outline-none transition-all duration-300 ${
            selected === c.id ? "!border-[#0071e3] ring-2 ring-[#0071e3]/15 !shadow-lg !shadow-blue-500/10" : ""
          }`}
        >
          <div className="text-2xl mb-2.5">{FLAG[c.id] ?? "🌍"}</div>
          <div className="text-[13px] font-semibold text-[#1d1d1f] truncate">{c.name_zh}</div>
          <div className="mt-3 text-[22px] font-bold text-[#1d1d1f] tracking-tight leading-none">
            ${c.market_size_usd_b.toFixed(1)}B
          </div>
          <div className="text-[11px] text-[#86868b] mt-1">市場規模 ({c.year})</div>
          <div className={`mt-2 text-[13px] font-semibold ${c.cagr_pct >= 0 ? "text-green-600" : "text-red-600"}`}>
            {c.cagr_pct >= 0 ? "+" : ""}{c.cagr_pct.toFixed(1)}% CAGR
          </div>
        </button>
      ))}
    </div>
  );
}
