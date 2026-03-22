import { Suspense } from "react";
import { ChatWindow } from "@/components/ai/ChatWindow";
import { fetchSuggestedQuestions } from "@/lib/api-client";

export const dynamic = "force-dynamic";

async function SuggestedQuestions() {
  const questions = await fetchSuggestedQuestions().catch(() => [] as string[]);
  return (
    <div className="flex flex-wrap gap-2 justify-center">
      {questions.map((q) => (
        <span key={q} data-question={q} className="suggested-question cursor-pointer rounded-full border border-[rgba(0,0,0,0.08)] bg-white px-4 py-2 text-[13px] text-[#424245] hover:border-[#0071e3] hover:text-[#0071e3] hover:bg-[#0071e3]/[0.04] transition-all duration-300 shadow-sm hover:shadow">
          {q}
        </span>
      ))}
    </div>
  );
}

export default function AIAssistantPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-10">
      <div className="text-center pt-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#0071e3] to-[#40a9ff] flex items-center justify-center mx-auto mb-5 shadow-lg shadow-blue-500/20">
          <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
          </svg>
        </div>
        <h1 className="text-[34px] font-bold tracking-[-0.01em] text-[#1d1d1f]">AI 法規助手</h1>
        <p className="text-[17px] text-[#6e6e73] mt-2">根據法規資料庫回答您的合規問題，並引用具體法規來源</p>
      </div>
      <div>
        <p className="text-[13px] text-[#86868b] mb-3 text-center tracking-wide">常見問題</p>
        <Suspense fallback={<div className="h-10 animate-pulse bg-[#f5f5f7] rounded-2xl" />}>
          <SuggestedQuestions />
        </Suspense>
      </div>
      <ChatWindow />
    </div>
  );
}
