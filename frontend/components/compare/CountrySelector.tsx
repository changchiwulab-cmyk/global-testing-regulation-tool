"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";

const ALL_COUNTRIES = [
  { id: "USA", flag: "🇺🇸", zh: "美國",   en: "USA" },
  { id: "EU",  flag: "🇪🇺", zh: "歐盟",   en: "EU" },
  { id: "JPN", flag: "🇯🇵", zh: "日本",   en: "Japan" },
  { id: "CHN", flag: "🇨🇳", zh: "中國",   en: "China" },
  { id: "TWN", flag: "🇹🇼", zh: "台灣",   en: "Taiwan" },
  { id: "VNM", flag: "🇻🇳", zh: "越南",   en: "Vietnam" },
];

interface Props {
  selectedCountries: string[];
}

export function CountrySelector({ selectedCountries }: Props) {
  const router = useRouter();

  const toggleCountry = useCallback(
    (id: string) => {
      const next = selectedCountries.includes(id)
        ? selectedCountries.filter((c) => c !== id)
        : [...selectedCountries, id];
      // Always keep at least one country selected
      if (next.length === 0) return;
      // Build URL directly from prop — no useSearchParams() needed, avoids hydration mismatch
      router.push(`/compare?countries=${next.join(",")}`);
    },
    [selectedCountries, router]
  );

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-slate-500 mr-1">選擇國家：</span>
      {ALL_COUNTRIES.map((c) => {
        const active = selectedCountries.includes(c.id);
        return (
          <button
            key={c.id}
            onClick={() => toggleCountry(c.id)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium border transition-all ${
              active
                ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            <span>{c.flag}</span>
            <span>{c.zh}</span>
          </button>
        );
      })}
    </div>
  );
}
