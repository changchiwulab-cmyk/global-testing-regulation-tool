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
  const data = await fetchRegulations(filters);

  if (data.items.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-slate-400">
        <p className="text-4xl mb-3">🔍</p>
        <p className="font-medium">找不到符合條件的法規</p>
        <p className="text-sm mt-1">請調整篩選條件或搜尋關鍵字</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">共 {data.total} 筆結果（第 {data.page}/{data.total_pages} 頁）</p>
      {data.items.map((r) => (
        <RegulationCard key={r.id} regulation={r} />
      ))}
      {/* Pagination */}
      {data.total_pages > 1 && (
        <div className="flex justify-center gap-2 pt-4">
          {Array.from({ length: data.total_pages }, (_, i) => i + 1).map((p) => (
            <a
              key={p}
              href={`?page=${p}`}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                p === data.page
                  ? "bg-blue-600 text-white"
                  : "border border-slate-200 text-slate-600 hover:bg-slate-50"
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
  const [countries, domains] = await Promise.all([fetchCountries(), fetchDomains()]);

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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">法規查詢</h1>
        <p className="text-slate-500 mt-1">搜尋美、歐、日、中、台、越六大市場的認證與合規要求</p>
      </div>

      <Suspense fallback={null}>
        <SearchBar />
      </Suspense>

      <div className="flex gap-8">
        <Suspense fallback={<div className="w-64 animate-pulse bg-slate-100 rounded-xl h-96" />}>
          <FilterPanel countries={countries} domains={domains} />
        </Suspense>

        <div className="flex-1 min-w-0">
          <Suspense fallback={
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-28 animate-pulse rounded-xl bg-slate-100" />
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
