"use client";

import { useState, useRef, useEffect } from "react";
import { generateReport, fetchReportStatus, reportDownloadUrl } from "@/lib/api-client";
import type { ReportFormat, ReportStatus } from "@/lib/types";

const COUNTRIES = [
  { id: "USA", label: "美國", flag: "🇺🇸" },
  { id: "EU",  label: "歐盟", flag: "🇪🇺" },
  { id: "JPN", label: "日本", flag: "🇯🇵" },
  { id: "CHN", label: "中國", flag: "🇨🇳" },
  { id: "TWN", label: "台灣", flag: "🇹🇼" },
  { id: "VNM", label: "越南", flag: "🇻🇳" },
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
  ready:      "報告已完成",
  error:      "產生錯誤",
};

export default function ReportsPage() {
  const [countries, setCountries] = useState<string[]>(["USA", "EU"]);
  const [domains, setDomains] = useState<string[]>(["PRODUCT_SAFETY"]);
  const [format, setFormat] = useState<ReportFormat>("pdf");
  const [jobId, setJobId] = useState<string | null>(null);
  const [status, setStatus] = useState<ReportStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [pollError, setPollError] = useState<string | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelledRef = useRef(false);

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      if (pollTimerRef.current) {
        clearTimeout(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };
  }, []);

  function toggle<T>(arr: T[], val: T): T[] {
    return arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];
  }

  async function handleGenerate() {
    if (!countries.length || !domains.length) return;
    setLoading(true);
    setJobId(null);
    setStatus(null);
    setPollError(null);
    cancelledRef.current = false;

    // Clear any existing poll timer
    if (pollTimerRef.current) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }

    try {
      const res = await generateReport({ countries, domains, format });
      setJobId(res.job_id);
      setStatus(res.status);
      let consecutiveFailures = 0;
      const poll = async () => {
        if (cancelledRef.current) return;
        try {
          const s = await fetchReportStatus(res.job_id);
          consecutiveFailures = 0;
          if (cancelledRef.current) return;
          setStatus(s.status);
          if (s.status === "generating" || s.status === "pending") {
            pollTimerRef.current = setTimeout(poll, 1500);
          }
        } catch {
          consecutiveFailures++;
          if (cancelledRef.current) return;
          if (consecutiveFailures >= 3) {
            setStatus("error");
            setPollError("報告狀態查詢連續失敗，請稍後重試");
          } else {
            pollTimerRef.current = setTimeout(poll, 1500);
          }
        }
      };
      pollTimerRef.current = setTimeout(poll, 1500);
    } catch {
      setStatus("error");
    } finally {
      setLoading(false);
    }
  }

  async function handleDownload() {
    if (!jobId) return;
    const url = reportDownloadUrl(jobId);
    const ext = format === "excel" ? "xlsx" : "pdf";
    const filename = `compliance_report.${ext}`;
    try {
      const res = await fetch(url);
      if (!res.ok) {
        alert(`下載失敗 (HTTP ${res.status})，請重新產生報告`);
        return;
      }
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } catch {
      alert("下載失敗，請重試");
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="text-center pt-4">
        <div className="w-14 h-14 rounded-2xl bg-[#f5f5f7] flex items-center justify-center mx-auto mb-5">
          <svg className="w-7 h-7 text-[#86868b]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
          </svg>
        </div>
        <h1 className="text-[34px] font-bold tracking-[-0.01em] text-[#1d1d1f]">合規報告產生</h1>
        <p className="text-[17px] text-[#6e6e73] mt-2">選擇目標市場與法規領域，下載 PDF 或 Excel 報告</p>
      </div>

      {/* Country select */}
      <section className="glass-card p-7 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-semibold text-[#86868b] uppercase tracking-wider">目標市場</h2>
          <span className="text-[12px] text-[#86868b]">已選 {countries.length} 個</span>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {COUNTRIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setCountries(toggle(countries, c.id))}
              className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-[13px] font-medium border transition-all duration-300 ${
                countries.includes(c.id)
                  ? "bg-[#0071e3] text-white border-[#0071e3] shadow-sm shadow-blue-500/15"
                  : "border-[rgba(0,0,0,0.08)] text-[#1d1d1f] hover:border-[rgba(0,0,0,0.15)] bg-white"
              }`}
            >
              <span>{c.flag}</span>
              <span>{c.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Domain select */}
      <section className="glass-card p-7 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-semibold text-[#86868b] uppercase tracking-wider">法規領域</h2>
          <span className="text-[12px] text-[#86868b]">已選 {domains.length} 個</span>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {DOMAINS.map((d) => (
            <button
              key={d.code}
              onClick={() => setDomains(toggle(domains, d.code))}
              className={`rounded-full px-5 py-2.5 text-[13px] font-medium border transition-all duration-300 ${
                domains.includes(d.code)
                  ? "bg-[#1d1d1f] text-white border-[#1d1d1f]"
                  : "border-[rgba(0,0,0,0.08)] text-[#1d1d1f] hover:border-[rgba(0,0,0,0.15)] bg-white"
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>
      </section>

      {/* Format select */}
      <section className="glass-card p-7 space-y-4">
        <h2 className="text-[13px] font-semibold text-[#86868b] uppercase tracking-wider">報告格式</h2>
        <div className="flex gap-3">
          {(["pdf", "excel"] as ReportFormat[]).map((f) => (
            <button
              key={f}
              onClick={() => setFormat(f)}
              className={`flex-1 rounded-2xl px-5 py-4 text-[14px] font-medium border transition-all duration-300 flex items-center justify-center gap-2.5 ${
                format === f
                  ? "bg-[#1d1d1f] text-white border-[#1d1d1f]"
                  : "border-[rgba(0,0,0,0.08)] text-[#1d1d1f] hover:border-[rgba(0,0,0,0.15)] bg-white"
              }`}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                {f === "pdf" ? (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.375 19.5h17.25m-17.25 0a1.125 1.125 0 01-1.125-1.125M3.375 19.5h7.5c.621 0 1.125-.504 1.125-1.125m-9.75 0V5.625m0 12.75v-1.5c0-.621.504-1.125 1.125-1.125m18.375 2.625V5.625m0 12.75c0 .621-.504 1.125-1.125 1.125m1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125m0 3.75h-7.5A1.125 1.125 0 0112 18.375m9.75-12.75c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125m19.5 0v1.5c0 .621-.504 1.125-1.125 1.125M2.25 5.625v1.5c0 .621.504 1.125 1.125 1.125m0 0h17.25m-17.25 0h7.5c.621 0 1.125.504 1.125 1.125M3.375 8.25c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125m17.25-3.75h-7.5c-.621 0-1.125.504-1.125 1.125m8.625-1.125c.621 0 1.125.504 1.125 1.125v1.5c0 .621-.504 1.125-1.125 1.125m-17.25 0h7.5m-7.5 0c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125M12 10.875v-1.5m0 1.5c0 .621-.504 1.125-1.125 1.125M12 10.875c0 .621.504 1.125 1.125 1.125m-2.25 0c.621 0 1.125.504 1.125 1.125M13.125 12h7.5m-7.5 0c-.621 0-1.125.504-1.125 1.125M20.625 12c.621 0 1.125.504 1.125 1.125v1.5c0 .621-.504 1.125-1.125 1.125m-17.25 0h7.5M12 14.625v-1.5m0 1.5c0 .621-.504 1.125-1.125 1.125M12 14.625c0 .621.504 1.125 1.125 1.125m-2.25 0c.621 0 1.125.504 1.125 1.125m0 0v1.5c0 .621-.504 1.125-1.125 1.125" />
                )}
              </svg>
              {f === "pdf" ? "PDF 文件" : "Excel 試算表"}
            </button>
          ))}
        </div>
      </section>

      {/* Generate button */}
      <button
        onClick={handleGenerate}
        disabled={loading || !countries.length || !domains.length}
        className="w-full rounded-full bg-[#0071e3] py-4 text-[15px] font-semibold text-white transition-all duration-300 hover:bg-[#0077ed] hover:shadow-lg hover:shadow-blue-500/20 hover:-translate-y-0.5 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:transform-none disabled:hover:shadow-none"
      >
        {loading ? "送出中..." : "產生報告"}
      </button>

      {/* Poll error banner */}
      {pollError && (
        <div className="p-4 bg-red-50/80 border border-red-200/60 rounded-2xl text-red-800 text-[13px]">
          {pollError}
        </div>
      )}

      {/* Status */}
      {status && jobId && (
        <div className={`glass-card p-7 animate-fade-in ${
          status === "ready" ? "!border-green-200/60" : status === "error" ? "!border-red-200/60" : "!border-amber-200/60"
        }`}>
          <div className="flex items-center gap-3">
            {(status === "pending" || status === "generating") && (
              <div className="w-5 h-5 animate-spin rounded-full border-2 border-[#0071e3] border-t-transparent" />
            )}
            {status === "ready" && (
              <div className="w-8 h-8 rounded-full bg-green-50 flex items-center justify-center">
                <svg className="w-4 h-4 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
            )}
            {status === "error" && (
              <div className="w-8 h-8 rounded-full bg-red-50 flex items-center justify-center">
                <svg className="w-4 h-4 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
            )}
            <span className="font-medium text-[15px] text-[#1d1d1f]">{STATUS_LABEL[status]}</span>
          </div>
          {status === "ready" && (
            <button
              onClick={handleDownload}
              className="mt-5 inline-flex items-center gap-2.5 rounded-full bg-[#0071e3] px-6 py-3 text-[14px] font-medium text-white transition-all duration-300 hover:bg-[#0077ed] hover:shadow-lg hover:shadow-blue-500/20"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              下載報告 ({format === "excel" ? "XLSX" : "PDF"})
            </button>
          )}
        </div>
      )}
    </div>
  );
}
