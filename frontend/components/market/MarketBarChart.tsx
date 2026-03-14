"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import type { MarketCountry } from "@/lib/types";

const BASE_COLORS: Record<string, string> = {
  USA: "#3b82f6",
  EU:  "#6366f1",
  JPN: "#ef4444",
  CHN: "#be123c",
  TWN: "#10b981",
  VNM: "#b91c1c",
};

const SELECTED_COLOR = "#1d4ed8";
const DEFAULT_COLOR  = "#64748b";

interface Props {
  countries: MarketCountry[];
  selected: string | null;
  onSelect: (id: string) => void;
}

export function MarketBarChart({ countries, selected, onSelect }: Props) {
  const data = countries.map((c) => ({
    id:   c.id,
    name: c.name_zh,
    size: c.market_size_usd_b,
    cagr: c.cagr_pct,
  }));

  return (
    <div className="grid sm:grid-cols-2 gap-4">
      {/* Market size bar chart */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">
          市場規模（十億美元）
        </h2>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={data} margin={{ top: 4, right: 8, bottom: 4, left: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 12 }} unit="B" axisLine={false} tickLine={false} />
            <Tooltip
              formatter={(value: number) => [`$${value.toFixed(1)}B`, "市場規模"]}
              cursor={{ fill: "rgba(0,0,0,0.04)" }}
            />
            <Bar
              dataKey="size"
              radius={[4, 4, 0, 0]}
              cursor="pointer"
              onClick={(d: { id: string }) => onSelect(d.id)}
            >
              {data.map((entry) => (
                <Cell
                  key={entry.id}
                  fill={
                    selected === entry.id
                      ? SELECTED_COLOR
                      : (BASE_COLORS[entry.id] ?? DEFAULT_COLOR)
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* CAGR bar chart */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">
          年複合成長率 CAGR（%）
        </h2>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={data} margin={{ top: 4, right: 8, bottom: 4, left: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 12 }} unit="%" axisLine={false} tickLine={false} />
            <Tooltip
              formatter={(value: number) => [`${value.toFixed(1)}%`, "CAGR"]}
              cursor={{ fill: "rgba(0,0,0,0.04)" }}
            />
            <Bar
              dataKey="cagr"
              radius={[4, 4, 0, 0]}
              cursor="pointer"
              onClick={(d: { id: string }) => onSelect(d.id)}
            >
              {data.map((entry) => (
                <Cell
                  key={entry.id}
                  fill={
                    selected === entry.id
                      ? SELECTED_COLOR
                      : (entry.cagr >= 0 ? "#10b981" : "#ef4444")
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
