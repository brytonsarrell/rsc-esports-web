import { cn } from "@/lib/utils";

/** Small uppercase label with a purple tick — used above section headings. */
export function Eyebrow({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "flex items-center gap-3 text-xs font-semibold tracking-[0.2em] text-rsc-purple-tint uppercase",
        className,
      )}
    >
      <span aria-hidden className="h-px w-8 bg-rsc-purple" />
      {children}
    </p>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  lead,
  className,
  align = "left",
}: {
  eyebrow?: string;
  title: React.ReactNode;
  lead?: React.ReactNode;
  className?: string;
  align?: "left" | "center";
}) {
  return (
    <div className={cn("max-w-3xl", align === "center" && "mx-auto text-center", className)}>
      {eyebrow && (
        <Eyebrow className={cn("mb-4", align === "center" && "justify-center")}>{eyebrow}</Eyebrow>
      )}
      <h2 className="text-4xl leading-none sm:text-5xl">{title}</h2>
      {lead && <p className="mt-5 text-lg leading-relaxed text-rsc-silver">{lead}</p>}
    </div>
  );
}
