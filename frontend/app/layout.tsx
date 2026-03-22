import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "全球檢測法規工具",
  description: "台灣企業進入國際市場的法規查詢平台",
};

const NAV_ITEMS = [
  { href: "/",                    label: "總覽" },
  { href: "/regulations",         label: "法規查詢" },
  { href: "/compare",             label: "國家比較" },
  { href: "/ai-assistant",        label: "AI 助手" },
  { href: "/reports",             label: "報告產生" },
  { href: "/market-intelligence", label: "市場情報" },
  { href: "/planner",             label: "時程規劃" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-TW" style={{ colorScheme: "light" }}>
      <body className={`${jakarta.variable} font-sans bg-[#fbfbfd] text-[#1d1d1f] antialiased`}>
        {/* Apple-style light frosted glass nav */}
        <nav className="sticky top-0 z-50 bg-[rgba(251,251,253,0.8)] backdrop-blur-xl backdrop-saturate-[180%] border-b border-[rgba(0,0,0,0.1)]">
          <div className="mx-auto max-w-[980px] px-6">
            <div className="flex h-12 items-center justify-between">
              <Link
                href="/"
                className="flex items-center gap-1.5 text-[14px] font-bold text-[#1d1d1f] tracking-[-0.01em] transition-opacity hover:opacity-70"
              >
                <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <circle cx="12" cy="12" r="10" />
                  <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
                <span>GRC</span>
              </Link>
              <div className="hidden md:flex items-center gap-0">
                {NAV_ITEMS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="px-3 py-1 text-[12px] font-medium text-[#424245] transition-colors hover:text-[#1d1d1f]"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </nav>
        <main className="mx-auto max-w-[980px] px-6 py-12">
          <div className="animate-fade-in">
            {children}
          </div>
        </main>
        <footer className="border-t border-[rgba(0,0,0,0.06)] bg-[#f5f5f7] mt-20">
          <div className="mx-auto max-w-[980px] px-6 py-4">
            <p className="text-[11px] text-[#86868b]">
              全球檢測法規工具 — 專為台灣企業設計的國際合規查詢平台
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
