"use client";

import { useEffect, useId, useState } from "react";
import { usePathname } from "next/navigation";
import { NavLinks, type NavItem } from "./NavLinks";

export function MobileMenu({
  items,
  footer,
}: {
  items: readonly NavItem[];
  footer?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const panelId = useId();

  // Close when the route changes.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex size-11 items-center justify-center text-rsc-silver hover:text-white"
      >
        <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
        <svg
          viewBox="0 0 24 24"
          className="size-6"
          aria-hidden
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      {open && (
        <div
          id={panelId}
          className="absolute inset-x-0 top-full border-b border-rsc-line bg-rsc-black px-4 pt-4 pb-6 shadow-2xl sm:px-6"
        >
          <NavLinks
            items={items}
            className="flex flex-col gap-1"
            linkClassName="py-3 text-lg"
            onNavigate={() => setOpen(false)}
          />
          {footer && (
            <div className="mt-4 flex flex-col gap-3 border-t border-rsc-line pt-4">{footer}</div>
          )}
        </div>
      )}
    </div>
  );
}
