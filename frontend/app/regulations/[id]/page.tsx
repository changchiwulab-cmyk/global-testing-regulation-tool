import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchRegulation } from "@/lib/api-client";
import { Badge } from "@/components/ui/Badge";
import { formatCurrency, formatDays, DOMAIN_LABELS } from "@/lib/utils";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  if (!value) return null;
  return (
    <div className="flex gap-4 py-4 border-b border-[rgba(0,0,0,0.04)] last:border-0">
      <dt className="w-36 flex-shrink-0 text-[13px] text-[#86868b]">{label}</dt>
      <dd className="text-[14px] text-[#1d1d1f]">{value}</dd>
    </div>
  );
}

export default async function RegulationDetailPage({ params }: PageProps) {
  const { id } = await params;
  const reg = await fetchRegulation(Number(id)).catch(() => null);

  if (!reg) notFound();

  const domain = DOMAIN_LABELS[reg.domain_code];
  const docs: string[] = Array.isArray(reg.required_documents) ? reg.required_documents : [];

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <Link href="/regulations" className="inline-flex items-center gap-1.5 text-[14px] text-[#0071e3] hover:underline transition-colors duration-300">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        返回法規列表
      </Link>

      {/* Header */}
      <div className="glass-card p-8">
        <div className="flex flex-wrap gap-2 mb-5">
          <Badge variant="info">{reg.country_id}</Badge>
          {reg.certification_code && <Badge variant="default">{reg.certification_code}</Badge>}
          {reg.mandatory && <Badge variant="danger">強制認證</Badge>}
          {domain && <Badge variant="outline">{domain.zh}</Badge>}
          <Badge variant={reg.status === "active" ? "success" : "warning"}>
            {reg.status === "active" ? "生效中" : reg.status === "draft" ? "草案" : "已廢止"}
          </Badge>
        </div>
        <h1 className="text-[28px] font-bold text-[#1d1d1f] tracking-[-0.01em] leading-tight">{reg.title_zh || reg.title_en}</h1>
        {reg.title_zh && reg.title_en && (
          <p className="text-[#86868b] mt-1.5 text-[14px]">{reg.title_en}</p>
        )}
        {reg.regulation_code && (
          <p className="text-[#86868b] mt-3 text-[13px] font-mono bg-[#f5f5f7] inline-block px-3 py-1 rounded-lg">{reg.regulation_code}</p>
        )}
      </div>

      {/* Key metrics */}
      <div className="stagger grid sm:grid-cols-3 gap-4">
        {[
          { label: "認證時程", value: formatDays(reg.typical_timeline_days) },
          { label: "預估費用", value: formatCurrency(reg.estimated_cost_usd) },
          { label: "更新週期", value: reg.renewal_period_months ? `${reg.renewal_period_months} 個月` : "—" },
        ].map((m) => (
          <div key={m.label} className="glass-card p-6 text-center">
            <div className="text-[22px] font-bold text-[#1d1d1f] tracking-tight">{m.value}</div>
            <div className="text-[12px] text-[#86868b] mt-1.5 tracking-wide">{m.label}</div>
          </div>
        ))}
      </div>

      {/* Summary */}
      {(reg.summary_zh || reg.summary_en) && (
        <section className="glass-card p-7">
          <h2 className="text-[13px] font-semibold text-[#86868b] uppercase tracking-wider mb-4">法規摘要</h2>
          {reg.summary_zh && <p className="text-[#1d1d1f] leading-[1.65] text-[15px]">{reg.summary_zh}</p>}
          {reg.summary_en && <p className="text-[#86868b] text-[14px] mt-3 leading-[1.6]">{reg.summary_en}</p>}
        </section>
      )}

      {/* Requirements */}
      {(reg.requirements_zh || reg.requirements_en) && (
        <section className="glass-card p-7">
          <h2 className="text-[13px] font-semibold text-[#86868b] uppercase tracking-wider mb-4">合規要求</h2>
          {reg.requirements_zh && <p className="text-[#1d1d1f] leading-[1.65] whitespace-pre-line text-[15px]">{reg.requirements_zh}</p>}
          {reg.requirements_en && <p className="text-[#86868b] text-[14px] mt-3 leading-[1.6] whitespace-pre-line">{reg.requirements_en}</p>}
        </section>
      )}

      {/* Details table */}
      <section className="glass-card p-7">
        <h2 className="text-[13px] font-semibold text-[#86868b] uppercase tracking-wider mb-4">詳細資訊</h2>
        <dl>
          <InfoRow label="主管機關" value={reg.issuing_body} />
          <InfoRow label="認證代碼" value={reg.certification_code} />
          <InfoRow label="法規代號" value={reg.regulation_code} />
          <InfoRow label="測試程序" value={reg.testing_procedure} />
          <InfoRow label="違規處罰" value={reg.non_compliance_penalty} />
          <InfoRow label="資料來源" value={reg.data_source} />
          <InfoRow
            label="官方網站"
            value={reg.official_url && (
              <a href={reg.official_url} target="_blank" rel="noopener noreferrer" className="text-[#0071e3] hover:underline break-all transition-colors duration-300">
                {reg.official_url}
              </a>
            )}
          />
        </dl>
      </section>

      {/* Required documents */}
      {docs.length > 0 && (
        <section className="glass-card p-7">
          <h2 className="text-[13px] font-semibold text-[#86868b] uppercase tracking-wider mb-4">所需文件</h2>
          <ul className="space-y-3">
            {docs.map((doc, i) => (
              <li key={i} className="flex items-center gap-3 text-[14px] text-[#1d1d1f]">
                <div className="w-6 h-6 rounded-full bg-[#0071e3]/10 flex items-center justify-center flex-shrink-0">
                  <svg className="w-3.5 h-3.5 text-[#0071e3]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                {doc}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ESG section */}
      {(reg.esg_score != null || reg.carbon_requirement || reg.renewable_energy_target || reg.esg_tags?.length) && (
        <section className="glass-card p-7 !border-green-100/60 bg-green-50/20">
          <h2 className="text-[13px] font-semibold text-green-700 uppercase tracking-wider mb-5">ESG 永續合規資訊</h2>
          {reg.esg_score != null && (
            <div className="mb-4 flex items-center gap-2.5">
              <span className="text-[14px] text-green-700">ESG 評分：</span>
              <span className="text-[28px] font-bold text-green-900 leading-none">{reg.esg_score}</span>
              <span className="text-[14px] text-green-600">/ 5</span>
            </div>
          )}
          {reg.carbon_requirement && (
            <div className="mb-4">
              <span className="text-[14px] font-medium text-green-700">碳排要求：</span>
              <p className="mt-1.5 text-[14px] text-green-900 leading-relaxed">{reg.carbon_requirement}</p>
            </div>
          )}
          {reg.renewable_energy_target && (
            <div className="mb-4">
              <span className="text-[14px] font-medium text-green-700">再生能源目標：</span>
              <p className="mt-1.5 text-[14px] text-green-900 leading-relaxed">{reg.renewable_energy_target}</p>
            </div>
          )}
          {reg.esg_tags && reg.esg_tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3">
              {reg.esg_tags.map(tag => (
                <span key={tag} className="rounded-full bg-green-100/80 px-3 py-1 text-[12px] font-medium text-green-800">{tag}</span>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
