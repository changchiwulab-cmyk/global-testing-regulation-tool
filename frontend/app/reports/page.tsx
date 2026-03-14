"use client";

import { useState } from "react";
import { generateReport, fetchReportStatus, reportDownloadUrl } from "@/lib/api-client";
import type { ReportFormat, ReportStatus } from "@/lib/types";

const COUNTRIES = [
  { id: "USA", label: "🇺🇸 美國" },
  { id: "EU",  label: "🇪🇺 歐盟" },
  { id: "JPN", label: "🇯🇵 日本" },
  { id: "CHN", label: "🇨🇳 中國" },
  { id: "TWN", label: "🇹🇼 台灣" },
  { id: "VNM", label: "🇻🇳 越南" },
];

const DOMAINS = [
  { code: "PRODUCT_SAFETY", label: "產品安全認證" },
  { code: "FOOD_MEDICAL",   label: "食品/醫療檢測" },
  { code: "ENV_CHEMICAL",   label: "環境/化學檢測" },
  { code: "COMPANY_REG",    label: "公司設立合規" },
];

const STATUS_LABEL: Record<ReportStatus, string> = {
  pending:    "等待中...",
  generating: "產生中...",
  ready:      "完成",
  error:      "錯誤",
};

export default function ReportsPage() {
  const [countries, setCountries] = useState<string[]>(["USA", "EU"]);
  const [domains, setDomains] = useState<string[]>(["PRODUCT_SAFETY"]);
  const [format, setFormat] = useState<ReportFormat>("pdf");
  const [jobId, setJobId] = useState<string | null>(null);
  const [status, setStatus] = useState<ReportStatus | null>(null);
  const [loading, setLoading] = useState(false);

  function toggle<T>(arr: T[], val: T): T[] {
    return arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];
  }

  async function handleGenerate() {
    if (!countries.length || !domains.length) return;
    setLoading(true);
    setJobId(null);
    setStatus(null);
    try {
      const res = await generateReport({ countries, domains, format });
      setJobId(res.job_id);
      setStatus(res.status);
      // Poll for completion
      const poll = async () => {
        const s = await fetchReportStatus(res.job_id);
        setStatus(s.status);
        if (s.status === "generating" || s.status === "pending") {
          setTimeout(poll, 1500);
        }
      };
      setTimeout(poll, 1500);
    } catch {
      setStatus("error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">合規報告產生</h1>
        <p className="text-slate-500 mt-1">選擇目標市場與法規領域，下載 PDF 或 Excel 報告</p>
      </div>

      {/* Country select */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
        <h2 className="font-semibold text-slate-700">目標市場</h2>
        <div className="flex flex-wrap gap-3">
          {COUNTRIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setCountries(toggle(countries, c.id))}
              className={`rounded-xl px-4 py-2 text-sm font-medium border transition ${
                countries.includes(c.id)
                  ? "bg-blue-600 text-white border-blue-600"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </section>

      {/* Domain select */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
        <h2 className="font-semibold text-slate-700">法規領域</h2>
        <div className="flex flex-wrap gap-3">
          {DOMAINS.map((d) => (
            <button
              key={d.code}
              onClick={() => setDomains(toggle(domains, d.code))}
              className={`rounded-xl px-4 py-2 text-sm font-medium border transition ${
                domains.includes(d.code)
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>
      </section>

      {/* Format select */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
        <h2 className="font-semibold text-slate-700">報告格式</h2>
        <div className="flex gap-3">
          {(["pdf", "excel"] as ReportFormat[]).map((f) => (
            <button
              key={f}
              onClick={() => setFormat(f)}
              className={`flex-1 rounded-xl px-4 py-3 text-sm font-medium border transition ${
                format === f
                  ? "bg-slate-800 text-white border-slate-800"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {f === "pdf" ? "📄 PDF" : "📊 Excel"}
            </button>
          ))}
        </div>
      </section>

      {/* Generate button */}
      <button
        onClick={handleGenerate}
        disabled={loading || !countries.length || !domains.length}
        className="w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition"
      >
        {loading ? "送出中..." : "產生報告"}
      </button>

      {/* Status */}
      {status && jobId && (
        <div className={`rounded-xl border p-5 ${
          status === "ready" ? "border-emerald-200 bg-emerald-50" : status === "error" ? "border-red-200 bg-red-50" : "border-amber-200 bg-amber-50"
        }`}>
          <div className="flex items-center gap-2">
            {(status === "pending" || status === "generating") && (
              <div className="w-4 h-4 animate-spin rounded-full border-2 border-amber-500 border-t-transparent" />
            )}
            <span className="font-medium text-sm">
              {STATUS_LABEL[status]}
            </span>
          </div>
          {status === "ready" && (
            <a
              href={reportDownloadUrl(jobId)}
              download
              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 transition"
            >
              ↓ 下載報告 ({format.toUpperCase()})
            </a>
          )}
        </div>
      )}
    </div>
  );
}
