"use client";

import type { MarketCountry } from "@/lib/types";

interface TagListProps {
  items: string[];
  dotColor: string;
  textColor: string;
}

function TagList({ items, dotColor, textColor }: TagListProps) {
  return (
    <ul className="space-y-2 mt-3">
      {items.map((item, i) => (
        <li key={i} className={`flex items-start gap-2 text-sm ${textColor}`}>
          <span className={`mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full ${dotColor}`} />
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
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-700 mb-1">
        {country.name_zh} — 市場深度分析
      </h2>
      <p className="text-sm text-slate-400 mb-6">
        市場規模 ${country.market_size_usd_b.toFixed(1)}B（{country.year}年）· CAGR{" "}
        {country.cagr_pct >= 0 ? "+" : ""}
        {country.cagr_pct.toFixed(1)}%
      </p>

      <div className="grid sm:grid-cols-3 gap-6">
        <div>
          <h3 className="text-xs font-semibold text-green-700 uppercase tracking-wider">
            ✅ 市場驅動力
          </h3>
          <TagList
            items={country.drivers}
            dotColor="bg-green-500"
            textColor="text-slate-700"
          />
        </div>

        <div>
          <h3 className="text-xs font-semibold text-amber-700 uppercase tracking-wider">
            ⚠️ 市場挑戰
          </h3>
          <TagList
            items={country.challenges}
            dotColor="bg-amber-500"
            textColor="text-slate-700"
          />
        </div>

        <div>
          <h3 className="text-xs font-semibold text-blue-700 uppercase tracking-wider">
            💡 進入機會
          </h3>
          <TagList
            items={country.opportunities}
            dotColor="bg-blue-500"
            textColor="text-slate-700"
          />
        </div>
      </div>
    </div>
  );
}
