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
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${info.color}`}>
      {info.zh}
    </span>
  );
}

function DomainCellView({ cell }: { cell: DomainCell }) {
  return (
    <div className="space-y-2 p-3.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-[#86868b]">{cell.regulation_count} 項法規</span>
        <ComplexityChip level={cell.complexity} />
      </div>
      {cell.certifications.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {cell.certifications.slice(0, 3).map((c) => (
            <span key={c} className="rounded-full bg-[#f5f5f7] px-2.5 py-0.5 text-[11px] text-[#1d1d1f] font-medium">{c}</span>
          ))}
          {cell.certifications.length > 3 && (
            <span className="text-[11px] text-[#86868b]">+{cell.certifications.length - 3}</span>
          )}
        </div>
      )}
      <div className="text-[11px] text-[#86868b] space-y-0.5">
        {cell.avg_timeline_days != null && <div>{formatDays(cell.avg_timeline_days)}</div>}
        {cell.avg_cost_usd != null && <div>{formatCurrency(cell.avg_cost_usd)}</div>}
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
      <div className="space-y-8">
        <div className="text-center pt-4">
          <h1 className="text-[34px] font-bold tracking-[-0.01em] text-[#1d1d1f]">國家法規比較矩陣</h1>
          <p className="text-[17px] text-[#6e6e73] mt-2">各國各領域認證複雜度、時程與費用一覽</p>
        </div>
        <CountrySelector selectedCountries={selectedCountries} />
        <div className="glass-card p-16 text-center">
          <p className="text-[15px] font-medium text-[#1d1d1f]">無法載入比較矩陣</p>
          <p className="text-[13px] text-[#86868b] mt-1">請確認後端服務正在執行</p>
        </div>
      </div>
    );
  }

  const domains = matrix.domains;

  return (
    <div className="space-y-10">
      <div className="text-center pt-4">
        <h1 className="text-[34px] font-bold tracking-[-0.01em] text-[#1d1d1f]">國家法規比較矩陣</h1>
        <p className="text-[17px] text-[#6e6e73] mt-2">各國各領域認證複雜度、時程與費用一覽</p>
      </div>

      <CountrySelector selectedCountries={selectedCountries} />

      {/* Legend */}
      <div className="flex items-center justify-center gap-5 text-[13px]">
        <span className="text-[#86868b]">複雜度：</span>
        {Object.entries(COMPLEXITY_LABEL).map(([k, v]) => (
          <span key={k} className={`inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold tracking-wide ${v.color}`}>
            {v.zh}
          </span>
        ))}
      </div>

      {/* Matrix table */}
      <div className="overflow-x-auto glass-card !rounded-2xl overflow-hidden">
        <table className="min-w-full text-[13px]">
          <thead>
            <tr className="border-b border-[rgba(0,0,0,0.06)] bg-[#fafafa]">
              <th className="sticky left-0 z-10 bg-[#fafafa] px-5 py-4 text-left text-[11px] font-semibold text-[#86868b] uppercase tracking-wider w-44">
                國家 / 地區
              </th>
              {domains.map((d) => (
                <th key={d} className="px-5 py-4 text-left text-[11px] font-semibold text-[#86868b] uppercase tracking-wider min-w-48">
                  <div>{DOMAIN_LABELS[d]?.zh ?? d}</div>
                  <div className="text-[10px] font-normal text-[#86868b] mt-0.5">{DOMAIN_LABELS[d]?.en ?? ""}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.countries.map((country, idx) => (
              <tr key={country.country_id} className={`border-b border-[rgba(0,0,0,0.04)] transition-colors duration-200 hover:bg-[#f5f5f7]/50`}>
                <td className="sticky left-0 z-10 px-5 py-4 font-medium text-[#1d1d1f] border-r border-[rgba(0,0,0,0.04)]" style={{ background: idx % 2 === 0 ? "white" : "#fafafa" }}>
                  <div className="flex items-center gap-2.5">
                    <span className="text-lg">{country.flag_emoji}</span>
                    <div>
                      <div className="text-[13px] font-medium">{country.country_name_zh}</div>
                      <div className="text-[11px] text-[#86868b]">{country.country_name_en}</div>
                    </div>
                  </div>
                </td>
                {domains.map((d) => {
                  const cell = country.domains[d];
                  return (
                    <td key={d} className="border-l border-[rgba(0,0,0,0.04)] align-top" style={{ background: idx % 2 === 0 ? "white" : "#fafafa" }}>
                      {cell ? <DomainCellView cell={cell} /> : <div className="p-3.5 text-center text-[#86868b] text-[12px]">—</div>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-[11px] text-[#86868b] text-right tracking-wide">
        資料更新時間：{new Date(matrix.generated_at).toLocaleString("zh-TW")}
      </p>
    </div>
  );
}
