"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const isConnectionError = error.name === "ApiConnectionError" ||
    error.message?.includes("ECONNREFUSED") ||
    error.message?.includes("fetch failed") ||
    error.message?.includes("無法連接");

  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] text-center px-4">
      {isConnectionError ? (
        <>
          <div className="w-12 h-12 rounded-full bg-[#f5f5f7] flex items-center justify-center mb-6">
            <svg className="w-6 h-6 text-[#86868b]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-[#1d1d1f] mb-2">後端服務未啟動</h2>
          <p className="text-[#6e6e73] mb-1">無法連接 API 伺服器 (localhost:8000)</p>
          <p className="text-sm text-[#86868b] mb-8">
            請在終端機執行：<code className="bg-[#f5f5f7] px-2 py-0.5 rounded-md font-mono text-[#1d1d1f] text-xs">make backend</code>
          </p>
        </>
      ) : (
        <>
          <div className="w-12 h-12 rounded-full bg-[#f5f5f7] flex items-center justify-center mb-6">
            <svg className="w-6 h-6 text-[#86868b]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-[#1d1d1f] mb-2">發生錯誤</h2>
          <p className="text-[#6e6e73] mb-8">{error.message}</p>
        </>
      )}
      <button
        onClick={reset}
        className="rounded-full bg-[#0071e3] px-6 py-2.5 text-sm font-medium text-white transition-all hover:bg-[#0077ed]"
      >
        重新載入
      </button>
    </div>
  );
}
