import { cn } from "@/lib/utils";

type Tone = "neutral" | "purple" | "success" | "warning" | "danger";

const tones: Record<Tone, string> = {
  neutral: "border-rsc-line bg-rsc-raised text-rsc-silver",
  purple: "border-rsc-purple/60 bg-rsc-purple/15 text-rsc-purple-tint",
  success: "border-rsc-success/40 bg-rsc-success/10 text-rsc-success",
  warning: "border-rsc-warning/40 bg-rsc-warning/10 text-rsc-warning",
  danger: "border-rsc-danger/40 bg-rsc-danger/10 text-rsc-danger",
};

export function Badge({
  tone = "neutral",
  children,
  className,
}: {
  tone?: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center border px-2 py-0.5 text-xs font-semibold tracking-wider uppercase",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
