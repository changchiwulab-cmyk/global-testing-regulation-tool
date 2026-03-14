import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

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
    <html lang="zh-TW">
      <body className={`${inter.className} bg-slate-50 text-slate-800 antialiased`}>
        <nav className="sticky top-0 z-50 border-b border-slate-200 bg-white/80 backdrop-blur-md shadow-sm">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex h-16 items-center justify-between">
              <Link href="/" className="flex items-center gap-2 font-bold text-slate-800 text-lg">
                <span className="text-2xl">🌐</span>
                <span>全球檢測法規工具</span>
              </Link>
              <div className="hidden md:flex items-center gap-1">
                {NAV_ITEMS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </nav>
        <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </main>
      </body>
    </html>
  );
}
