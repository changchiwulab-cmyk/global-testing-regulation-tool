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
      if (next.length === 0) return;
      router.push(`/compare?countries=${next.join(",")}`);
    },
    [selectedCountries, router]
  );

  return (
    <div className="flex flex-wrap items-center justify-center gap-2.5">
      {ALL_COUNTRIES.map((c) => {
        const active = selectedCountries.includes(c.id);
        return (
          <button
            key={c.id}
            onClick={() => toggleCountry(c.id)}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[13px] font-medium border transition-all duration-300 ${
              active
                ? "bg-[#0071e3] text-white border-[#0071e3] shadow-sm shadow-blue-500/15"
                : "bg-white text-[#1d1d1f] border-[rgba(0,0,0,0.08)] hover:border-[rgba(0,0,0,0.15)]"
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
