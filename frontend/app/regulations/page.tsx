import { Suspense } from "react";
import { fetchCountries, fetchDomains, fetchRegulations } from "@/lib/api-client";
import { FilterPanel } from "@/components/regulations/FilterPanel";
import { SearchBar } from "@/components/regulations/SearchBar";
import { RegulationCard } from "@/components/regulations/RegulationCard";
import type { RegulationFilters } from "@/lib/types";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<Record<string, string>>;
}

async function RegulationList({ filters }: { filters: RegulationFilters }) {
  let data;
  try {
    data = await fetchRegulations(filters);
  } catch {
    return (
      <div className="glass-card p-16 text-center">
        <div className="w-12 h-12 rounded-full bg-[#f5f5f7] flex items-center justify-center mx-auto mb-4">
          <svg className="w-6 h-6 text-[#86868b]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
          </svg>
        </div>
        <p className="text-[15px] font-medium text-[#1d1d1f]">無法載入法規資料</p>
        <p className="text-[13px] text-[#86868b] mt-1">請確認後端服務正在執行</p>
      </div>
    );
  }

  if (data.items.length === 0) {
    return (
      <div className="glass-card p-16 text-center">
        <div className="w-12 h-12 rounded-full bg-[#f5f5f7] flex items-center justify-center mx-auto mb-4">
          <svg className="w-6 h-6 text-[#86868b]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
        </div>
        <p className="text-[15px] font-medium text-[#1d1d1f]">找不到符合條件的法規</p>
        <p className="text-[13px] text-[#86868b] mt-1">請調整篩選條件或搜尋關鍵字</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-[13px] text-[#86868b] tracking-wide">
        共 <span className="font-medium text-[#424245]">{data.total}</span> 筆結果（第 {data.page}/{data.total_pages} 頁）
      </p>
      <div className="stagger space-y-3">
        {data.items.map((r) => (
          <RegulationCard key={r.id} regulation={r} />
        ))}
      </div>
      {data.total_pages > 1 && (
        <div className="flex justify-center gap-1.5 pt-8">
          {Array.from({ length: data.total_pages }, (_, i) => i + 1).map((p) => (
            <a
              key={p}
              href={`?page=${p}`}
              className={`rounded-full w-9 h-9 flex items-center justify-center text-[13px] font-medium transition-all duration-300 ${
                p === data.page
                  ? "bg-[#0071e3] text-white shadow-sm"
                  : "text-[#6e6e73] hover:bg-[#f5f5f7]"
              }`}
            >
              {p}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

export default async function RegulationsPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  let countries: Awaited<ReturnType<typeof fetchCountries>> = [];
  let domains: Awaited<ReturnType<typeof fetchDomains>> = [];
  let filterLoadFailed = false;
  try {
    [countries, domains] = await Promise.all([fetchCountries(), fetchDomains()]);
  } catch {
    countries = [];
    domains = [];
    filterLoadFailed = true;
  }

  const filters: RegulationFilters = {
    country:   sp.country,
    domain:    sp.domain,
    search:    sp.search,
    status:    sp.status as RegulationFilters["status"],
    mandatory: sp.mandatory !== undefined ? sp.mandatory === "true" : undefined,
    page:      sp.page ? Number(sp.page) : 1,
    esg_only:  sp.esg_only === "true",
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-[34px] font-bold tracking-[-0.01em] text-[#1d1d1f]">法規查詢</h1>
        <p className="text-[17px] text-[#6e6e73] mt-2">搜尋美、歐、日、中、台、越六大市場的認證與合規要求</p>
      </div>

      <Suspense fallback={null}>
        <SearchBar />
      </Suspense>

      {filterLoadFailed && (
        <div className="p-4 bg-amber-50/80 border border-amber-200/60 rounded-2xl text-amber-800 text-[13px]">
          篩選條件載入失敗，請重新整理頁面
        </div>
      )}

      <div className="flex gap-10">
        <Suspense fallback={<div className="w-56 animate-pulse bg-[#f5f5f7] rounded-2xl h-96" />}>
          <FilterPanel countries={countries} domains={domains} />
        </Suspense>

        <div className="flex-1 min-w-0">
          <Suspense fallback={
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-28 animate-pulse rounded-2xl bg-[#f5f5f7]" />
              ))}
            </div>
          }>
            <RegulationList filters={filters} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
