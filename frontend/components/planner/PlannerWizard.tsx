"use client";

import { useState } from "react";
import { calculatePlan } from "@/lib/api-client";
import type { PlannerResponse } from "@/lib/types";
import { DOMAIN_LABELS } from "@/lib/utils";

const COUNTRIES = [
  { id: "USA", flag: "🇺🇸", label: "美國" },
  { id: "EU",  flag: "🇪🇺", label: "歐盟" },
  { id: "JPN", flag: "🇯🇵", label: "日本" },
  { id: "CHN", flag: "🇨🇳", label: "中國" },
  { id: "TWN", flag: "🇹🇼", label: "台灣" },
  { id: "VNM", flag: "🇻🇳", label: "越南" },
];

const DOMAINS = Object.entries(DOMAIN_LABELS).map(([code, info]) => ({
  id: code,
  label: info.zh,
}));

interface Props {
  onResult: (result: PlannerResponse) => void;
}

export function PlannerWizard({ onResult }: Props) {
  const [selectedCountries, setSelectedCountries] = useState<string[]>(["USA", "EU"]);
  const [selectedDomains, setSelectedDomains]     = useState<string[]>(["PRODUCT_SAFETY"]);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);

  function toggleItem(list: string[], setList: (v: string[]) => void, id: string) {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (selectedCountries.length === 0 || selectedDomains.length === 0) {
      setError("請至少選擇一個國家和一個法規領域");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const result = await calculatePlan({ countries: selectedCountries, domains: selectedDomains });
      onResult(result);
    } catch {
      setError("無法計算時程規劃，請確認後端服務正在執行");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="glass-card p-8 space-y-8">
      <h2 className="text-[13px] font-semibold text-[#86868b] uppercase tracking-[0.08em]">規劃設定</h2>

      <div>
        <label className="block text-[13px] text-[#6e6e73] mb-3">
          目標市場 <span className="text-[#86868b]">（可多選）</span>
        </label>
        <div className="flex flex-wrap gap-2.5">
          {COUNTRIES.map((c) => {
            const active = selectedCountries.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => toggleItem(selectedCountries, setSelectedCountries, c.id)}
                className={`flex items-center gap-2 rounded-full border px-5 py-2.5 text-[13px] font-medium transition-all duration-300 ${
                  active
                    ? "border-[#0071e3] bg-[#0071e3] text-white shadow-sm shadow-blue-500/15"
                    : "border-[rgba(0,0,0,0.08)] bg-white text-[#1d1d1f] hover:border-[rgba(0,0,0,0.15)]"
                }`}
              >
                <span>{c.flag}</span>
                <span>{c.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="block text-[13px] text-[#6e6e73] mb-3">
          法規領域 <span className="text-[#86868b]">（可多選）</span>
        </label>
        <div className="flex flex-wrap gap-2.5">
          {DOMAINS.map((d) => {
            const active = selectedDomains.includes(d.id);
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => toggleItem(selectedDomains, setSelectedDomains, d.id)}
                className={`rounded-full border px-5 py-2.5 text-[13px] font-medium transition-all duration-300 ${
                  active
                    ? "border-[#1d1d1f] bg-[#1d1d1f] text-white"
                    : "border-[rgba(0,0,0,0.08)] bg-white text-[#1d1d1f] hover:border-[rgba(0,0,0,0.15)]"
                }`}
              >
                {d.label}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <p className="text-[13px] text-red-700 bg-red-50/80 border border-red-100/60 rounded-2xl px-5 py-3.5">{error}</p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-full bg-[#0071e3] px-6 py-4 text-[15px] font-semibold text-white transition-all duration-300 hover:bg-[#0077ed] hover:shadow-lg hover:shadow-blue-500/20 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:transform-none disabled:hover:shadow-none"
      >
        {loading ? "計算中..." : "計算認證時程規劃"}
      </button>
    </form>
  );
}
