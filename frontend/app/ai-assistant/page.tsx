import { Suspense } from "react";
import { ChatWindow } from "@/components/ai/ChatWindow";
import { fetchSuggestedQuestions } from "@/lib/api-client";

export const dynamic = "force-dynamic";

async function SuggestedQuestions() {
  const questions = await fetchSuggestedQuestions().catch(() => [] as string[]);
  return (
    <div className="flex flex-wrap gap-2">
      {questions.map((q) => (
        <span key={q} data-question={q} className="suggested-question cursor-pointer rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-sm text-blue-700 hover:bg-blue-100 transition">
          {q}
        </span>
      ))}
    </div>
  );
}

export default function AIAssistantPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">AI 法規助手</h1>
        <p className="text-slate-500 mt-1">根據法規資料庫回答您的合規問題，並引用具體法規來源</p>
      </div>

      <div>
        <p className="text-sm text-slate-500 mb-3">常見問題：</p>
        <Suspense fallback={<div className="h-10 animate-pulse bg-slate-100 rounded-xl" />}>
          <SuggestedQuestions />
        </Suspense>
      </div>

      <ChatWindow />
    </div>
  );
}
