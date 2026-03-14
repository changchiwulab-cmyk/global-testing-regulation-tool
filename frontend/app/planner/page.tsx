"use client";

import { useState } from "react";
import type { PlannerResponse } from "@/lib/types";
import { PlannerWizard } from "@/components/planner/PlannerWizard";
import { GanttChart } from "@/components/planner/GanttChart";

export default function PlannerPage() {
  const [result, setResult] = useState<PlannerResponse | null>(null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">認證時程規劃</h1>
        <p className="text-slate-500 mt-1">
          選擇目標市場與法規領域，自動比較並行與循序認證策略
        </p>
      </div>

      <PlannerWizard onResult={setResult} />

      {result && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-700">📅 規劃結果</h2>
          <GanttChart
            parallel={result.parallel}
            sequential={result.sequential}
            recommended={result.recommended}
            savingsDays={result.savings_days}
          />
        </div>
      )}

      {!result && (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-slate-400 shadow-sm">
          <p className="text-4xl mb-3">📅</p>
          <p className="font-medium">完成上方設定，即可查看認證時程規劃</p>
          <p className="text-sm mt-1">系統將自動比較並行與循序兩種策略</p>
        </div>
      )}
    </div>
  );
}
