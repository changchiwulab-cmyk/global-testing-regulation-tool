"use client";

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import type { MarketCountry } from "@/lib/types";

const SELECTED_COLOR = "#0071e3";
const DEFAULT_COLOR  = "#86868b";

interface Props {
  countries: MarketCountry[];
  selected: string | null;
  onSelect: (id: string) => void;
}

export function MarketBarChart({ countries, selected, onSelect }: Props) {
  const data = countries.map((c) => ({
    id: c.id, name: c.name_zh, size: c.market_size_usd_b, cagr: c.cagr_pct,
  }));

  return (
    <div className="grid sm:grid-cols-2 gap-5">
      <div className="glass-card p-7">
        <h2 className="text-[11px] font-semibold text-[#86868b] uppercase tracking-[0.08em] mb-5">
          市場規模（十億美元）
        </h2>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={data} margin={{ top: 4, right: 8, bottom: 4, left: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f2" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#86868b" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 12, fill: "#86868b" }} unit="B" axisLine={false} tickLine={false} />
            <Tooltip
              formatter={(value: number) => [`$${value.toFixed(1)}B`, "市場規模"]}
              cursor={{ fill: "rgba(0,0,0,0.02)" }}
              contentStyle={{ borderRadius: 12, border: "1px solid rgba(0,0,0,0.06)", boxShadow: "0 4px 16px rgba(0,0,0,0.06)", fontSize: 13 }}
            />
            <Bar dataKey="size" radius={[8, 8, 0, 0]} cursor="pointer" onClick={(d: { id: string }) => onSelect(d.id)}>
              {data.map((entry) => (
                <Cell key={entry.id} fill={selected === entry.id ? SELECTED_COLOR : DEFAULT_COLOR} opacity={selected === entry.id ? 1 : 0.4} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="glass-card p-7">
        <h2 className="text-[11px] font-semibold text-[#86868b] uppercase tracking-[0.08em] mb-5">
          年複合成長率 CAGR（%）
        </h2>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={data} margin={{ top: 4, right: 8, bottom: 4, left: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f2" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#86868b" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 12, fill: "#86868b" }} unit="%" axisLine={false} tickLine={false} />
            <Tooltip
              formatter={(value: number) => [`${value.toFixed(1)}%`, "CAGR"]}
              cursor={{ fill: "rgba(0,0,0,0.02)" }}
              contentStyle={{ borderRadius: 12, border: "1px solid rgba(0,0,0,0.06)", boxShadow: "0 4px 16px rgba(0,0,0,0.06)", fontSize: 13 }}
            />
            <Bar dataKey="cagr" radius={[8, 8, 0, 0]} cursor="pointer" onClick={(d: { id: string }) => onSelect(d.id)}>
              {data.map((entry) => (
                <Cell key={entry.id} fill={selected === entry.id ? SELECTED_COLOR : (entry.cagr >= 0 ? "#34c759" : "#ff3b30")} opacity={selected === entry.id ? 1 : 0.5} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
