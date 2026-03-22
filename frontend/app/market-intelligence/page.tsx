import { fetchMarketIntelligence } from "@/lib/api-client";
import { MarketIntelligenceClient } from "@/components/market/MarketIntelligenceClient";

export const dynamic = "force-dynamic";

export default async function MarketIntelligencePage() {
  let countries;
  try {
    const data = await fetchMarketIntelligence();
    countries = data.countries;
  } catch {
    return (
      <div className="space-y-8">
        <div className="text-center pt-4">
          <div className="w-14 h-14 rounded-2xl bg-[#f5f5f7] flex items-center justify-center mx-auto mb-5">
            <svg className="w-7 h-7 text-[#86868b]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
            </svg>
          </div>
          <h1 className="text-[34px] font-bold tracking-[-0.01em] text-[#1d1d1f]">市場情報</h1>
          <p className="text-[17px] text-[#6e6e73] mt-2">各目標市場的規模、成長率與進入機會</p>
        </div>
        <div className="glass-card p-16 text-center">
          <p className="text-[15px] font-medium text-[#1d1d1f]">無法載入市場情報資料</p>
          <p className="text-[13px] text-[#86868b] mt-1">請確認後端服務正在執行</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <div className="text-center pt-4">
        <div className="w-14 h-14 rounded-2xl bg-[#f5f5f7] flex items-center justify-center mx-auto mb-5">
          <svg className="w-7 h-7 text-[#86868b]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
          </svg>
        </div>
        <h1 className="text-[34px] font-bold tracking-[-0.01em] text-[#1d1d1f]">市場情報</h1>
        <p className="text-[17px] text-[#6e6e73] mt-2">各目標市場的規模、成長率與進入機會分析</p>
      </div>
      <MarketIntelligenceClient countries={countries} />
    </div>
  );
}
