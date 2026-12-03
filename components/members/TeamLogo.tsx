import { cn } from "@/lib/utils";

export function TeamLogo({
  src,
  name,
  className,
}: {
  src: string | null | undefined;
  name: string;
  className?: string;
}) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" className={cn("size-16 object-contain", className)} />;
  }
  const initials = name
    .replace(/^RSC\s+/i, "")
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-16 items-center justify-center border border-rsc-purple/50 bg-rsc-purple/15 font-display text-2xl font-bold text-rsc-purple-tint clip-corner",
        className,
      )}
    >
      {initials}
    </span>
  );
}
