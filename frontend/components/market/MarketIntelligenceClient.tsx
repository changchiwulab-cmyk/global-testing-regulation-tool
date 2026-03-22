"use client";

import { useState } from "react";
import type { MarketCountry } from "@/lib/types";
import { MarketCards } from "./MarketCards";
import { MarketBarChart } from "./MarketBarChart";
import { MarketDetailPanel } from "./MarketDetailPanel";

interface Props {
  countries: MarketCountry[];
}

export function MarketIntelligenceClient({ countries }: Props) {
  const [selected, setSelected] = useState<string | null>(
    countries[0]?.id ?? null
  );

  const selectedCountry = countries.find((c) => c.id === selected) ?? null;

  function handleSelect(id: string) {
    setSelected(id === selected ? null : id);
  }

  return (
    <div className="space-y-6">
      <MarketCards countries={countries} selected={selected} onSelect={handleSelect} />
      <MarketBarChart countries={countries} selected={selected} onSelect={handleSelect} />

      {selectedCountry && <MarketDetailPanel country={selectedCountry} />}

      {!selectedCountry && (
        <div className="glass-card p-16 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#f5f5f7] flex items-center justify-center mx-auto mb-5">
            <svg className="w-7 h-7 text-[#86868b]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
            </svg>
          </div>
          <p className="text-[15px] font-medium text-[#1d1d1f]">點選上方國家卡片或長條圖</p>
          <p className="text-[13px] text-[#86868b] mt-1.5">查看市場深度分析</p>
        </div>
      )}
    </div>
  );
}
