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

  function toggleItem(
    list: string[],
    setList: (v: string[]) => void,
    id: string
  ) {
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
      const result = await calculatePlan({
        countries: selectedCountries,
        domains:   selectedDomains,
      });
      onResult(result);
    } catch {
      setError("無法計算時程規劃，請確認後端服務正在執行");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6"
    >
      <h2 className="font-semibold text-slate-700 text-lg">規劃設定</h2>

      {/* Country selection */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-3">
          目標市場 <span className="text-slate-400 font-normal">（可多選）</span>
        </label>
        <div className="flex flex-wrap gap-2">
          {COUNTRIES.map((c) => {
            const active = selectedCountries.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => toggleItem(selectedCountries, setSelectedCountries, c.id)}
                className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition ${
                  active
                    ? "border-blue-500 bg-blue-500 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`}
              >
                <span>{c.flag}</span>
                <span>{c.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Domain selection */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-3">
          法規領域 <span className="text-slate-400 font-normal">（可多選）</span>
        </label>
        <div className="flex flex-wrap gap-2">
          {DOMAINS.map((d) => {
            const active = selectedDomains.includes(d.id);
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => toggleItem(selectedDomains, setSelectedDomains, d.id)}
                className={`rounded-full border px-3 py-1.5 text-sm font-medium transition ${
                  active
                    ? "border-indigo-500 bg-indigo-500 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`}
              >
                {d.label}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-2">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {loading ? "計算中…" : "⚡ 計算認證時程規劃"}
      </button>
    </form>
  );
}
