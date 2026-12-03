"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export type NavItem = { href: string; label: string; exact?: boolean };

export function NavLinks({
  items,
  className,
  linkClassName,
  onNavigate,
}: {
  items: readonly NavItem[];
  className?: string;
  linkClassName?: string;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  return (
    <ul className={className}>
      {items.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative inline-flex items-center font-display text-base font-semibold tracking-wider uppercase transition-colors",
                active ? "text-white" : "text-rsc-silver hover:text-white",
                linkClassName,
              )}
            >
              {item.label}
              {active && (
                <span aria-hidden className="absolute inset-x-0 -bottom-1 h-0.5 bg-rsc-purple" />
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Non-interactive fallback used while the pathname-aware links stream in. */
export function StaticNavLinks({
  items,
  className,
  linkClassName,
}: {
  items: readonly NavItem[];
  className?: string;
  linkClassName?: string;
}) {
  return (
    <ul className={className}>
      {items.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            className={cn(
              "inline-flex items-center font-display text-base font-semibold tracking-wider text-rsc-silver uppercase hover:text-white",
              linkClassName,
            )}
          >
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
