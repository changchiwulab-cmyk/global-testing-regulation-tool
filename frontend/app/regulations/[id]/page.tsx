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
    <div className="flex gap-3 py-3 border-b border-slate-100 last:border-0">
      <dt className="w-40 flex-shrink-0 text-sm font-medium text-slate-500">{label}</dt>
      <dd className="text-sm text-slate-700">{value}</dd>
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
    <div className="max-w-4xl space-y-6">
      <div>
        <Link href="/regulations" className="text-sm text-blue-500 hover:text-blue-700">
          ← 返回法規列表
        </Link>
      </div>

      {/* Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-wrap gap-2 mb-4">
          <Badge variant="info">{reg.country_id}</Badge>
          {reg.certification_code && <Badge variant="default">{reg.certification_code}</Badge>}
          {reg.mandatory && <Badge variant="danger">強制認證</Badge>}
          {domain && <Badge variant="outline">{domain.zh}</Badge>}
          <Badge variant={reg.status === "active" ? "success" : "warning"}>
            {reg.status === "active" ? "生效中" : reg.status === "draft" ? "草案" : "已廢止"}
          </Badge>
        </div>
        <h1 className="text-2xl font-bold text-slate-800">{reg.title_zh || reg.title_en}</h1>
        {reg.title_zh && reg.title_en && (
          <p className="text-slate-400 mt-1">{reg.title_en}</p>
        )}
        {reg.regulation_code && (
          <p className="text-slate-500 mt-2 text-sm font-mono">{reg.regulation_code}</p>
        )}
      </div>

      {/* Key metrics */}
      <div className="grid sm:grid-cols-3 gap-4">
        {[
          { label: "認證時程", value: formatDays(reg.typical_timeline_days), icon: "⏱" },
          { label: "預估費用", value: formatCurrency(reg.estimated_cost_usd), icon: "💰" },
          { label: "更新週期", value: reg.renewal_period_months ? `${reg.renewal_period_months} 個月` : "—", icon: "🔄" },
        ].map((m) => (
          <div key={m.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm text-center">
            <div className="text-2xl mb-1">{m.icon}</div>
            <div className="text-lg font-semibold text-slate-800">{m.value}</div>
            <div className="text-xs text-slate-400 mt-0.5">{m.label}</div>
          </div>
        ))}
      </div>

      {/* Summary */}
      {(reg.summary_zh || reg.summary_en) && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-slate-700 mb-3">法規摘要</h2>
          {reg.summary_zh && <p className="text-slate-600 leading-relaxed">{reg.summary_zh}</p>}
          {reg.summary_en && <p className="text-slate-400 text-sm mt-2 leading-relaxed">{reg.summary_en}</p>}
        </section>
      )}

      {/* Requirements */}
      {(reg.requirements_zh || reg.requirements_en) && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-slate-700 mb-3">合規要求</h2>
          {reg.requirements_zh && <p className="text-slate-600 leading-relaxed whitespace-pre-line">{reg.requirements_zh}</p>}
          {reg.requirements_en && <p className="text-slate-400 text-sm mt-2 leading-relaxed whitespace-pre-line">{reg.requirements_en}</p>}
        </section>
      )}

      {/* Details table */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-slate-700 mb-4">詳細資訊</h2>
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
              <a href={reg.official_url} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline break-all">
                {reg.official_url}
              </a>
            )}
          />
        </dl>
      </section>

      {/* Required documents */}
      {docs.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-slate-700 mb-3">所需文件</h2>
          <ul className="space-y-2">
            {docs.map((doc, i) => (
              <li key={i} className="flex items-center gap-2 text-sm text-slate-600">
                <span className="text-blue-400">✓</span> {doc}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ESG section */}
      {(reg.esg_score != null || reg.carbon_requirement || reg.renewable_energy_target || reg.esg_tags?.length) && (
        <section className="rounded-2xl border border-green-200 bg-green-50 p-6">
          <h2 className="mb-4 text-lg font-semibold text-green-800 flex items-center gap-2">
            🌱 ESG 永續合規資訊
          </h2>
          {reg.esg_score != null && (
            <div className="mb-3 flex items-center gap-2">
              <span className="text-sm font-medium text-green-700">ESG 評分：</span>
              <span className="text-2xl font-bold text-green-900">{reg.esg_score}</span>
              <span className="text-sm text-green-600">/ 5</span>
            </div>
          )}
          {reg.carbon_requirement && (
            <div className="mb-2">
              <span className="text-sm font-medium text-green-700">碳排要求：</span>
              <p className="mt-1 text-sm text-green-900">{reg.carbon_requirement}</p>
            </div>
          )}
          {reg.renewable_energy_target && (
            <div className="mb-2">
              <span className="text-sm font-medium text-green-700">再生能源目標：</span>
              <p className="mt-1 text-sm text-green-900">{reg.renewable_energy_target}</p>
            </div>
          )}
          {reg.esg_tags && reg.esg_tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {reg.esg_tags.map(tag => (
                <span key={tag} className="rounded-full bg-green-200 px-3 py-1 text-xs text-green-800">
                  {tag}
                </span>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
