import Link from "next/link";

/**
 * Placeholder RSC mark (original artwork: shield + double chevron).
 * TODO(RSC): replace with the official logo files when supplied.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 36" aria-hidden className={className ?? "h-9 w-8"}>
      <path
        d="M16 1.5 29.5 6v12c0 8-5.6 13.7-13.5 16.5C8.1 31.7 2.5 26 2.5 18V6L16 1.5Z"
        fill="#111018"
        stroke="#6D35A8"
        strokeWidth="2"
      />
      <path d="M9 11.5 16 16l7-4.5v4L16 20l-7-4.5v-4Z" fill="#B48BE0" />
      <path d="M9 18.5 16 23l7-4.5v4L16 27l-7-4.5v-4Z" fill="#6D35A8" />
    </svg>
  );
}

export function Logo({ href = "/", compact = false }: { href?: string; compact?: boolean }) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3"
      aria-label="Rogue Shadow Company home"
    >
      <LogoMark />
      <span className="flex flex-col leading-none">
        <span className="font-display text-xl font-bold tracking-[0.12em] uppercase">RSC</span>
        {!compact && (
          <span className="hidden text-[0.65rem] font-semibold tracking-[0.3em] text-rsc-silver uppercase sm:block">
            Rogue Shadow Company
          </span>
        )}
      </span>
    </Link>
  );
}
