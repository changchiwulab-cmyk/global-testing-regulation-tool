import Link from "next/link";
import { fetchCountries, fetchDomains, fetchRegulations } from "@/lib/api-client";
import { DOMAIN_LABELS } from "@/lib/utils";

export const dynamic = "force-dynamic";

const FEATURES = [
  {
    href: "/regulations",
    icon: "📋",
    title: "法規查詢",
    desc: "搜尋並篩選美國、歐盟、日本、中國、台灣、越南的最新法規與認證要求",
  },
  {
    href: "/compare",
    icon: "📊",
    title: "國家比較",
    desc: "一覽各國各領域的認證複雜度、時程與費用比較矩陣",
  },
  {
    href: "/ai-assistant",
    icon: "🤖",
    title: "AI 智能助手",
    desc: "用中文或英文提問，AI 根據法規資料庫回答並引用來源",
  },
  {
    href: "/reports",
    icon: "📄",
    title: "報告產生",
    desc: "選擇目標市場與領域，一鍵產生 PDF 或 Excel 合規報告",
  },
];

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
    <div className="space-y-12">
      {/* Hero */}
      <section className="rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 px-8 py-14 text-white shadow-xl">
        <div className="max-w-2xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/20 px-4 py-1.5 text-sm font-medium">
            <span>🇹🇼</span> 專為台灣企業設計
          </div>
          <h1 className="text-4xl font-bold leading-tight mb-4">
            全球檢測法規<br />一站式查詢平台
          </h1>
          <p className="text-blue-100 text-lg mb-8">
            進軍美國、歐盟、日本、中國、台灣、越南市場前，先了解產品安全認證、食品醫療法規、環境化學規範與公司設立要求。
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/regulations" className="rounded-xl bg-white px-6 py-3 text-sm font-semibold text-blue-700 shadow hover:bg-blue-50 transition">
              開始查詢法規 →
            </Link>
            <Link href="/ai-assistant" className="rounded-xl border border-white/40 bg-white/10 px-6 py-3 text-sm font-semibold text-white hover:bg-white/20 transition">
              詢問 AI 助手
            </Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-3 gap-4">
        {[
          { value: stats.total, label: "法規條目" },
          { value: stats.countries, label: "目標市場" },
          { value: stats.domains, label: "法規領域" },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <div className="text-3xl font-bold text-blue-600">{s.value}+</div>
            <div className="mt-1 text-sm text-slate-500">{s.label}</div>
          </div>
        ))}
      </section>

      {/* Features */}
      <section>
        <h2 className="text-xl font-semibold text-slate-800 mb-5">功能模組</h2>
        <div className="grid md:grid-cols-2 gap-4">
          {FEATURES.map((f) => (
            <Link
              key={f.href}
              href={f.href}
              className="group flex gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md hover:border-slate-300 transition"
            >
              <span className="text-3xl flex-shrink-0">{f.icon}</span>
              <div>
                <h3 className="font-semibold text-slate-800 group-hover:text-blue-600 transition-colors">{f.title}</h3>
                <p className="text-sm text-slate-500 mt-1">{f.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Domain quick links */}
      <section>
        <h2 className="text-xl font-semibold text-slate-800 mb-5">依領域瀏覽</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {Object.entries(DOMAIN_LABELS).map(([code, info]) => (
            <Link
              key={code}
              href={`/regulations?domain=${code}`}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow-md hover:border-blue-200 hover:bg-blue-50 transition"
            >
              <div className="font-medium text-slate-700">{info.zh}</div>
              <div className="text-xs text-slate-400 mt-0.5">{info.en}</div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
