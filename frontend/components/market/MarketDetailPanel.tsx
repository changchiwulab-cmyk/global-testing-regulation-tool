"use client";

import type { MarketCountry } from "@/lib/types";

interface TagListProps {
  items: string[];
  dotColor: string;
}

function TagList({ items, dotColor }: TagListProps) {
  return (
    <ul className="space-y-2.5 mt-3">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-2.5 text-[14px] text-[#1d1d1f] leading-relaxed">
          <span className={`mt-2 h-1.5 w-1.5 flex-shrink-0 rounded-full ${dotColor}`} />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

interface Props {
  country: MarketCountry;
}

export function MarketDetailPanel({ country }: Props) {
  return (
    <div className="glass-card p-8 animate-fade-in">
      <h2 className="text-[19px] font-semibold text-[#1d1d1f] mb-1.5">
        {country.name_zh} — 市場深度分析
      </h2>
      <p className="text-[14px] text-[#86868b] mb-8">
        市場規模 ${country.market_size_usd_b.toFixed(1)}B（{country.year}年）· CAGR{" "}
        {country.cagr_pct >= 0 ? "+" : ""}{country.cagr_pct.toFixed(1)}%
      </p>

      <div className="grid sm:grid-cols-3 gap-10">
        <div>
          <h3 className="text-[11px] font-semibold text-green-600 uppercase tracking-[0.08em]">市場驅動力</h3>
          <TagList items={country.drivers} dotColor="bg-green-500" />
        </div>
        <div>
          <h3 className="text-[11px] font-semibold text-amber-600 uppercase tracking-[0.08em]">市場挑戰</h3>
          <TagList items={country.challenges} dotColor="bg-amber-500" />
        </div>
        <div>
          <h3 className="text-[11px] font-semibold text-[#0071e3] uppercase tracking-[0.08em]">進入機會</h3>
          <TagList items={country.opportunities} dotColor="bg-[#0071e3]" />
        </div>
      </div>
    </div>
  );
}
