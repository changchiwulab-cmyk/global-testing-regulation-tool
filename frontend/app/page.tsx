import Link from "next/link";
import { fetchCountries, fetchDomains, fetchRegulations } from "@/lib/api-client";
import { DOMAIN_LABELS } from "@/lib/utils";

export const dynamic = "force-dynamic";

const FEATURES = [
  { href: "/regulations", title: "法規查詢", desc: "搜尋六大市場的最新法規與認證要求", detail: "美國・歐盟・日本・中國・台灣・越南", icon: "M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" },
  { href: "/compare", title: "國家比較", desc: "各國各領域認證複雜度、時程與費用矩陣", detail: "一目了然的比較分析", icon: "M3 10h18M3 14h18M9 4v16M15 4v16" },
  { href: "/ai-assistant", title: "AI 助手", desc: "用中文或英文提問法規問題", detail: "智能回答並引用具體來源", icon: "M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" },
  { href: "/reports", title: "報告產生", desc: "一鍵產生 PDF 或 Excel 合規報告", detail: "選擇市場與領域即可下載", icon: "M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" },
  { href: "/market-intelligence", title: "市場情報", desc: "各市場規模、成長率與進入機會", detail: "深度分析驅動力與挑戰", icon: "M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" },
  { href: "/planner", title: "時程規劃", desc: "自動比較並行與循序認證策略", detail: "視覺化甘特圖呈現", icon: "M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" },
];

const DOMAIN_ICONS: Record<string, string> = {
  PRODUCT_SAFETY: "M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z",
  FOOD_MEDICAL: "M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19 14.5M14.25 3.104c.251.023.501.05.75.082M19 14.5l-2.47 2.47a2.25 2.25 0 01-1.591.659H9.061a2.25 2.25 0 01-1.591-.659L5 14.5m14 0V17a2.25 2.25 0 01-2.25 2.25H7.25A2.25 2.25 0 015 17v-2.5",
  ENV_CHEMICAL: "M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418",
  COMPANY_REG: "M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 0h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008z",
};

async function getStats() {
  try {
    const [regs, countries, domains] = await Promise.all([
      fetchRegulations({ page: 1 }),
      fetchCountries(),
      fetchDomains(),
    ]);
    return { total: regs.total, countries: countries.length, domains: domains.length };
  } catch {
    return { total: 0, countries: 6, domains: 4 };
  }
}

export default async function HomePage() {
  const stats = await getStats();

  return (
    <div className="space-y-28">
      {/* Hero */}
      <section className="text-center pt-16 pb-4">
        <p className="text-[#0071e3] text-[13px] font-semibold tracking-[0.06em] uppercase mb-5">
          專為台灣企業設計
        </p>
        <h1 className="text-[52px] sm:text-[64px] font-bold tracking-[-0.03em] leading-[1.05] text-[#1d1d1f]">
          全球檢測法規
          <br />
          <span className="bg-gradient-to-r from-[#0071e3] to-[#40a9ff] bg-clip-text text-transparent">
            一站式查詢平台
          </span>
        </h1>
        <p className="mt-6 text-[19px] text-[#6e6e73] max-w-[540px] mx-auto leading-[1.47] font-normal">
          進軍國際市場前，先掌握產品安全認證、食品醫療法規、環境化學規範與公司設立要求。
        </p>
        <div className="mt-10 flex justify-center gap-4">
          <Link href="/regulations" className="inline-flex items-center rounded-full bg-[#0071e3] px-8 py-3.5 text-[15px] font-medium text-white transition-all duration-300 hover:bg-[#0077ed] hover:shadow-lg hover:shadow-blue-500/20 hover:-translate-y-0.5">
            開始查詢法規
          </Link>
          <Link href="/ai-assistant" className="inline-flex items-center rounded-full border border-[#0071e3] px-8 py-3.5 text-[15px] font-medium text-[#0071e3] transition-all duration-300 hover:bg-[#0071e3]/[0.06]">
            詢問 AI 助手
          </Link>
        </div>
      </section>

      {/* Stats */}
      <section className="stagger grid grid-cols-3 gap-8 max-w-md mx-auto">
        {[
          { value: stats.total, label: "法規條目", suffix: "+" },
          { value: stats.countries, label: "目標市場", suffix: "" },
          { value: stats.domains, label: "法規領域", suffix: "" },
        ].map((s) => (
          <div key={s.label} className="text-center">
            <div className="text-[44px] font-bold text-[#1d1d1f] tracking-tight leading-none">{s.value}{s.suffix}</div>
            <div className="mt-2 text-[13px] text-[#86868b] tracking-wide">{s.label}</div>
          </div>
        ))}
      </section>

      {/* Features */}
      <section>
        <h2 className="text-center text-[34px] font-bold text-[#1d1d1f] tracking-[-0.01em] mb-2">功能模組</h2>
        <p className="text-center text-[17px] text-[#6e6e73] mb-12">從法規搜尋到報告產出，一套工具完成國際合規佈局</p>
        <div className="stagger grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f) => (
            <Link key={f.href} href={f.href} className="glass-card group p-7 flex flex-col">
              <div className="w-10 h-10 rounded-xl bg-[#f5f5f7] flex items-center justify-center mb-4 group-hover:bg-[#0071e3]/10 transition-colors duration-300">
                <svg className="w-5 h-5 text-[#86868b] group-hover:text-[#0071e3] transition-colors duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d={f.icon} />
                </svg>
              </div>
              <h3 className="text-[17px] font-semibold text-[#1d1d1f] group-hover:text-[#0071e3] transition-colors duration-300">{f.title}</h3>
              <p className="mt-2 text-[15px] text-[#6e6e73] leading-relaxed flex-1">{f.desc}</p>
              <p className="mt-4 text-[12px] text-[#86868b]">{f.detail}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Domain quick links */}
      <section>
        <h2 className="text-center text-[34px] font-bold text-[#1d1d1f] tracking-[-0.01em] mb-2">依領域瀏覽</h2>
        <p className="text-center text-[17px] text-[#6e6e73] mb-12">快速進入特定法規類別</p>
        <div className="stagger grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Object.entries(DOMAIN_LABELS).map(([code, info]) => (
            <Link key={code} href={`/regulations?domain=${code}`} className="glass-card p-6 group">
              <div className="w-9 h-9 rounded-lg bg-[#f5f5f7] flex items-center justify-center mb-3 group-hover:bg-[#0071e3]/10 transition-colors duration-300">
                <svg className="w-[18px] h-[18px] text-[#86868b] group-hover:text-[#0071e3] transition-colors duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d={DOMAIN_ICONS[code] ?? "M12 6v12m6-6H6"} />
                </svg>
              </div>
              <div className="text-[15px] font-semibold text-[#1d1d1f] group-hover:text-[#0071e3] transition-colors duration-300">{info.zh}</div>
              <div className="text-[12px] text-[#86868b] mt-1">{info.en}</div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
