import { fetchComparisonMatrix } from "@/lib/api-client";
import { CountrySelector } from "@/components/compare/CountrySelector";
import { DOMAIN_LABELS, COMPLEXITY_LABEL, formatDays, formatCurrency } from "@/lib/utils";
import type { DomainCell } from "@/lib/types";

export const dynamic = "force-dynamic";

const DEFAULT_COUNTRIES = ["USA", "EU", "JPN", "CHN", "TWN", "VNM"];

interface PageProps {
  searchParams: Promise<Record<string, string>>;
}

function ComplexityChip({ level }: { level: string }) {
  const info = COMPLEXITY_LABEL[level] ?? COMPLEXITY_LABEL.low;
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${info.color}`}>
      {info.zh}
    </span>
  );
}

function DomainCellView({ cell }: { cell: DomainCell }) {
  return (
    <div className="space-y-1.5 p-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{cell.regulation_count} 項法規</span>
        <ComplexityChip level={cell.complexity} />
      </div>
      {cell.certifications.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {cell.certifications.slice(0, 3).map((c) => (
            <span key={c} className="rounded bg-blue-100 px-1.5 py-0.5 text-xs text-blue-700">{c}</span>
          ))}
          {cell.certifications.length > 3 && (
            <span className="text-xs text-slate-400">+{cell.certifications.length - 3}</span>
          )}
        </div>
      )}
      <div className="text-xs text-slate-400 space-y-0.5">
        {cell.avg_timeline_days != null && <div>⏱ {formatDays(cell.avg_timeline_days)}</div>}
        {cell.avg_cost_usd != null && <div>💰 {formatCurrency(cell.avg_cost_usd)}</div>}
      </div>
    </div>
  );
}

export default async function ComparePage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const selectedCountries = sp.countries ? sp.countries.split(",") : DEFAULT_COUNTRIES;

  let matrix;
  try {
    matrix = await fetchComparisonMatrix(selectedCountries);
  } catch {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">國家法規比較矩陣</h1>
          <p className="text-slate-500 mt-1">各國各領域認證複雜度、時程與費用一覽</p>
        </div>
        <CountrySelector selectedCountries={selectedCountries} />
        <div className="rounded-xl border border-red-200 bg-red-50 p-8 text-center text-red-600">
          <p className="font-medium">無法載入比較矩陣</p>
          <p className="text-sm mt-1">請確認後端服務正在執行</p>
        </div>
      </div>
    );
  }

  const domains = matrix.domains;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">國家法規比較矩陣</h1>
        <p className="text-slate-500 mt-1">各國各領域認證複雜度、時程與費用一覽</p>
      </div>

      {/* Country selector — pure client component, no Suspense needed */}
      <CountrySelector selectedCountries={selectedCountries} />

      {/* Legend */}
      <div className="flex items-center gap-4 text-sm">
        <span className="text-slate-500">複雜度：</span>
        {Object.entries(COMPLEXITY_LABEL).map(([k, v]) => (
          <span key={k} className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${v.color}`}>
            {v.zh}
          </span>
        ))}
      </div>

      {/* Matrix table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-sm">
        <table className="min-w-full bg-white text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              <th className="sticky left-0 z-10 bg-slate-50 px-4 py-3 text-left font-semibold text-slate-700 w-40">
                國家 / 地區
              </th>
              {domains.map((d) => (
                <th key={d} className="px-4 py-3 text-left font-semibold text-slate-700 min-w-48">
                  <div>{DOMAIN_LABELS[d]?.zh ?? d}</div>
                  <div className="text-xs font-normal text-slate-400">{DOMAIN_LABELS[d]?.en ?? ""}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.countries.map((country, idx) => (
              <tr key={country.country_id} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50/50"}>
                <td className="sticky left-0 z-10 px-4 py-3 font-medium text-slate-700 border-r border-slate-100" style={{ background: idx % 2 === 0 ? "white" : "rgb(248 250 252 / 0.5)" }}>
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{country.flag_emoji}</span>
                    <div>
                      <div>{country.country_name_zh}</div>
                      <div className="text-xs text-slate-400">{country.country_name_en}</div>
                    </div>
                  </div>
                </td>
                {domains.map((d) => {
                  const cell = country.domains[d];
                  return (
                    <td key={d} className="border-l border-slate-100 align-top">
                      {cell ? (
                        <DomainCellView cell={cell} />
                      ) : (
                        <div className="p-3 text-center text-slate-300 text-xs">—</div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-slate-400 text-right">
        資料更新時間：{new Date(matrix.generated_at).toLocaleString("zh-TW")}
      </p>
    </div>
  );
}
