import { cn } from "@/lib/utils";

/** Signed-URL avatar (private bucket) with an initial fallback. Plain <img>: signed URLs change per request. */
export function Avatar({
  src,
  name,
  size = "lg",
}: {
  src: string | null;
  name: string;
  size?: "md" | "lg" | "xl";
}) {
  const dims = { md: "size-12 text-lg", lg: "size-24 text-3xl", xl: "size-32 text-5xl" }[size];
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" className={cn("object-cover clip-corner", dims)} />;
  }
  return (
    <span
      aria-hidden
      className={cn(
        "flex items-center justify-center bg-rsc-raised font-display font-bold text-rsc-purple-tint clip-corner",
        dims,
      )}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}
