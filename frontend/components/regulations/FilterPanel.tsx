"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import type { Country, Domain } from "@/lib/types";
import { DOMAIN_LABELS } from "@/lib/utils";

interface Props {
  countries: Country[];
  domains: Domain[];
}

export function FilterPanel({ countries, domains }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const update = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      params.delete("page");
      router.push(`${pathname}?${params.toString()}`);
    },
    [router, pathname, searchParams]
  );

  const current = {
    country:   searchParams.get("country") ?? "",
    domain:    searchParams.get("domain") ?? "",
    mandatory: searchParams.get("mandatory") ?? "",
    status:    searchParams.get("status") ?? "",
    esg_only:  searchParams.get("esg_only") ?? "",
  };

  const selectClass = "w-full rounded-xl border border-[rgba(0,0,0,0.08)] bg-white px-3.5 py-2.5 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none focus:ring-4 focus:ring-[#0071e3]/10 transition-all duration-300";

  return (
    <aside className="w-56 flex-shrink-0 space-y-5">
      <h2 className="text-[11px] font-semibold text-[#86868b] uppercase tracking-[0.08em]">篩選條件</h2>

      <div>
        <label className="block text-[13px] text-[#6e6e73] mb-2">國家 / 地區</label>
        <select value={current.country} onChange={(e) => update("country", e.target.value)} className={selectClass}>
          <option value="">全部國家</option>
          {countries.map((c) => (
            <option key={c.id} value={c.id}>{c.flag_emoji} {c.name_zh} ({c.name_en})</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-[13px] text-[#6e6e73] mb-2">法規領域</label>
        <select value={current.domain} onChange={(e) => update("domain", e.target.value)} className={selectClass}>
          <option value="">全部領域</option>
          {domains.map((d) => (
            <option key={d.code} value={d.code}>{DOMAIN_LABELS[d.code]?.zh ?? d.name_zh}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-[13px] text-[#6e6e73] mb-2">強制性</label>
        <select value={current.mandatory} onChange={(e) => update("mandatory", e.target.value)} className={selectClass}>
          <option value="">全部</option>
          <option value="true">強制認證</option>
          <option value="false">自願認證</option>
        </select>
      </div>

      <div>
        <label className="block text-[13px] text-[#6e6e73] mb-2">狀態</label>
        <select value={current.status} onChange={(e) => update("status", e.target.value)} className={selectClass}>
          <option value="">全部狀態</option>
          <option value="active">生效中</option>
          <option value="draft">草案</option>
          <option value="superseded">已廢止</option>
        </select>
      </div>

      <div>
        <label className="flex items-center gap-2.5 text-[13px] text-[#6e6e73] cursor-pointer py-1">
          <input
            type="checkbox"
            checked={current.esg_only === "true"}
            onChange={(e) => update("esg_only", e.target.checked ? "true" : "")}
            className="h-4 w-4 rounded border-[rgba(0,0,0,0.15)] text-[#0071e3] focus:ring-[#0071e3]/20"
          />
          ESG 合規優先
        </label>
      </div>

      {(current.country || current.domain || current.mandatory || current.status || current.esg_only) && (
        <button
          onClick={() => router.push(pathname)}
          className="w-full rounded-xl border border-[rgba(0,0,0,0.08)] py-2.5 text-[13px] text-[#6e6e73] hover:bg-[#f5f5f7] hover:text-[#1d1d1f] transition-all duration-300"
        >
          清除篩選條件
        </button>
      )}
    </aside>
  );
}
