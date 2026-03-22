"use client";

import { useState, useRef, useEffect, FormEvent } from "react";
import { askAI } from "@/lib/api-client";
import type { AIQueryResponse } from "@/lib/types";

interface Message {
  role: "user" | "assistant";
  content: string;
  sources?: AIQueryResponse["sources"];
}

export function ChatWindow() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | undefined>();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest("[data-question]");
      if (el) {
        const q = (el as HTMLElement).dataset.question;
        if (q) setInput(q);
      }
    };
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, []);

  async function send(e: FormEvent) {
    e.preventDefault();
    const question = input.trim();
    if (!question || loading) return;

    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: question }]);
    setLoading(true);

    try {
      const res = await askAI({ question, session_id: sessionId });
      setSessionId(res.session_id);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: res.answer, sources: res.sources },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "抱歉，查詢時發生錯誤。請確認 AI 服務是否正常運作。" },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col glass-card overflow-hidden">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-5 min-h-[420px] max-h-[600px]">
        {messages.length === 0 && (
          <div className="flex items-center justify-center h-full text-[#86868b] text-sm">
            <div className="text-center">
              <div className="w-14 h-14 rounded-2xl bg-[#f5f5f7] flex items-center justify-center mx-auto mb-4">
                <svg className="w-7 h-7 text-[#86868b]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
                </svg>
              </div>
              <p className="text-[15px] font-medium text-[#1d1d1f]">請輸入您的法規問題</p>
              <p className="text-[13px] text-[#86868b] mt-1">或點擊上方建議問題開始</p>
            </div>
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[80%] rounded-2xl px-5 py-3.5 ${
              msg.role === "user"
                ? "bg-[#0071e3] text-white rounded-br-lg"
                : "bg-white text-[#1d1d1f] rounded-bl-lg border border-[rgba(0,0,0,0.06)] shadow-sm"
            }`}>
              <p className="text-[14px] leading-[1.6] whitespace-pre-line">{msg.content}</p>
              {msg.sources && msg.sources.length > 0 && (
                <div className="mt-3 pt-3 border-t border-[rgba(0,0,0,0.06)] space-y-1.5">
                  <p className="text-[11px] font-semibold text-[#86868b] uppercase tracking-wider">引用來源</p>
                  {msg.sources.map((s) => (
                    <div key={s.regulation_id} className="inline-flex items-center gap-1.5 bg-[#0071e3]/[0.08] rounded-full px-3 py-1 mr-1.5 mb-1">
                      <span className="text-[11px] font-medium text-[#0071e3]">
                        {s.title_en} ({s.country_id})
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-white border border-[rgba(0,0,0,0.06)] shadow-sm rounded-2xl rounded-bl-lg px-5 py-4">
              <div className="flex gap-1.5 items-center">
                <div className="w-2 h-2 rounded-full bg-[#86868b] animate-bounce" style={{ animationDelay: "0ms" }} />
                <div className="w-2 h-2 rounded-full bg-[#86868b] animate-bounce" style={{ animationDelay: "150ms" }} />
                <div className="w-2 h-2 rounded-full bg-[#86868b] animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form onSubmit={send} className="border-t border-[rgba(0,0,0,0.06)] p-4 flex gap-3 bg-[#fafafa]/50">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="輸入法規相關問題..."
          disabled={loading}
          className="flex-1 rounded-xl border border-[rgba(0,0,0,0.08)] bg-white px-4 py-3 text-[14px] text-[#1d1d1f] placeholder:text-[#86868b] focus:border-[#0071e3] focus:outline-none focus:ring-4 focus:ring-[#0071e3]/10 disabled:opacity-50 transition-all duration-300"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="rounded-xl bg-[#0071e3] px-6 py-3 text-[14px] font-medium text-white hover:bg-[#0077ed] disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-300"
        >
          送出
        </button>
      </form>
    </div>
  );
}
