"use client";

import { useState } from "react";
import type { PlannerResponse } from "@/lib/types";
import { PlannerWizard } from "@/components/planner/PlannerWizard";
import { GanttChart } from "@/components/planner/GanttChart";

export default function PlannerPage() {
  const [result, setResult] = useState<PlannerResponse | null>(null);

  return (
    <div className="space-y-10">
      <div className="text-center pt-4">
        <div className="w-14 h-14 rounded-2xl bg-[#f5f5f7] flex items-center justify-center mx-auto mb-5">
          <svg className="w-7 h-7 text-[#86868b]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
          </svg>
        </div>
        <h1 className="text-[34px] font-bold tracking-[-0.01em] text-[#1d1d1f]">認證時程規劃</h1>
        <p className="text-[17px] text-[#6e6e73] mt-2">選擇目標市場與法規領域，自動比較並行與循序認證策略</p>
      </div>

      <PlannerWizard onResult={setResult} />

      {result && (
        <GanttChart
          parallel={result.parallel}
          sequential={result.sequential}
          recommended={result.recommended}
          savingsDays={result.savings_days}
        />
      )}

      {!result && (
        <div className="glass-card p-20 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#f5f5f7] flex items-center justify-center mx-auto mb-5">
            <svg className="w-7 h-7 text-[#86868b]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
            </svg>
          </div>
          <p className="text-[15px] font-medium text-[#1d1d1f]">完成上方設定，即可查看認證時程規劃</p>
          <p className="text-[13px] text-[#86868b] mt-1.5">系統將自動比較並行與循序兩種策略</p>
        </div>
      )}
    </div>
  );
}
