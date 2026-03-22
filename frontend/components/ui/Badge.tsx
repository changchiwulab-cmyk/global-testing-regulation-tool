import { cn } from "@/lib/utils";

type Variant = "default" | "success" | "warning" | "danger" | "info" | "outline";

const variants: Record<Variant, string> = {
  default:  "bg-[#f5f5f7] text-[#1d1d1f]",
  success:  "bg-green-50 text-green-700",
  warning:  "bg-amber-50 text-amber-700",
  danger:   "bg-red-50 text-red-700",
  info:     "bg-[#0071e3]/[0.08] text-[#0071e3]",
  outline:  "border border-[rgba(0,0,0,0.08)] text-[#6e6e73] bg-transparent",
};

interface BadgeProps {
  children: React.ReactNode;
  variant?: Variant;
  className?: string;
}

export function Badge({ children, variant = "default", className }: BadgeProps) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide", variants[variant], className)}>
      {children}
    </span>
  );
}
