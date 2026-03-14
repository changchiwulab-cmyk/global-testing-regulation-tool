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
      <MarketCards
        countries={countries}
        selected={selected}
        onSelect={handleSelect}
      />

      <MarketBarChart
        countries={countries}
        selected={selected}
        onSelect={handleSelect}
      />

      {selectedCountry && (
        <MarketDetailPanel country={selectedCountry} />
      )}

      {!selectedCountry && (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-400 shadow-sm">
          <p className="text-3xl mb-2">📊</p>
          <p className="font-medium">點選上方國家卡片或長條圖，查看市場深度分析</p>
        </div>
      )}
    </div>
  );
}
