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
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">市場情報</h1>
          <p className="text-slate-500 mt-1">各目標市場的規模、成長率與進入機會</p>
        </div>
        <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-red-600">
          <p className="font-medium">無法載入市場情報資料</p>
          <p className="text-sm mt-1">請確認後端服務正在執行</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">市場情報</h1>
        <p className="text-slate-500 mt-1">各目標市場的規模、成長率與進入機會分析</p>
      </div>

      <MarketIntelligenceClient countries={countries} />
    </div>
  );
}
