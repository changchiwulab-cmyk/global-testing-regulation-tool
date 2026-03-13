import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number | null | undefined, currency = "USD"): string {
  if (amount == null) return "—";
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
}

export function formatDays(days: number | null | undefined): string {
  if (days == null) return "—";
  if (days < 30) return `${days} 天`;
  const months = Math.round(days / 30);
  return `約 ${months} 個月`;
}

export const DOMAIN_LABELS: Record<string, { zh: string; en: string; color: string }> = {
  PRODUCT_SAFETY: { zh: "產品安全認證", en: "Product Safety", color: "blue" },
  FOOD_MEDICAL:   { zh: "食品/醫療檢測", en: "Food & Medical", color: "green" },
  ENV_CHEMICAL:   { zh: "環境/化學檢測", en: "Environmental", color: "teal" },
  COMPANY_REG:    { zh: "公司設立合規", en: "Company Reg.", color: "purple" },
};

export const COMPLEXITY_LABEL: Record<string, { zh: string; color: string }> = {
  low:    { zh: "低",  color: "text-emerald-700 bg-emerald-50" },
  medium: { zh: "中",  color: "text-amber-700 bg-amber-50" },
  high:   { zh: "高",  color: "text-red-700 bg-red-50" },
};
