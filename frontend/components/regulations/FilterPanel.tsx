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
      params.delete("page"); // reset to page 1 when filters change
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

  return (
    <aside className="w-64 flex-shrink-0 space-y-5">
      <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">篩選條件</h2>

      {/* Country */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">國家 / 地區</label>
        <select
          value={current.country}
          onChange={(e) => update("country", e.target.value)}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
        >
          <option value="">全部國家</option>
          {countries.map((c) => (
            <option key={c.id} value={c.id}>
              {c.flag_emoji} {c.name_zh} ({c.name_en})
            </option>
          ))}
        </select>
      </div>

      {/* Domain */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">法規領域</label>
        <select
          value={current.domain}
          onChange={(e) => update("domain", e.target.value)}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
        >
          <option value="">全部領域</option>
          {domains.map((d) => (
            <option key={d.code} value={d.code}>
              {DOMAIN_LABELS[d.code]?.zh ?? d.name_zh}
            </option>
          ))}
        </select>
      </div>

      {/* Mandatory */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">強制性</label>
        <select
          value={current.mandatory}
          onChange={(e) => update("mandatory", e.target.value)}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
        >
          <option value="">全部</option>
          <option value="true">強制認證</option>
          <option value="false">自願認證</option>
        </select>
      </div>

      {/* Status */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">狀態</label>
        <select
          value={current.status}
          onChange={(e) => update("status", e.target.value)}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
        >
          <option value="">全部狀態</option>
          <option value="active">生效中</option>
          <option value="draft">草案</option>
          <option value="superseded">已廢止</option>
        </select>
      </div>

      {/* ESG only */}
      <div>
        <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={current.esg_only === "true"}
            onChange={(e) => update("esg_only", e.target.checked ? "true" : "")}
            className="h-4 w-4 rounded border-slate-300 text-green-600 focus:ring-green-500"
          />
          <span className="flex items-center gap-1">🌱 ESG 合規優先</span>
        </label>
      </div>

      {/* Clear */}
      {(current.country || current.domain || current.mandatory || current.status || current.esg_only) && (
        <button
          onClick={() => router.push(pathname)}
          className="w-full rounded-lg border border-slate-200 py-2 text-sm text-slate-500 hover:bg-slate-50 transition"
        >
          清除篩選條件
        </button>
      )}
    </aside>
  );
}
