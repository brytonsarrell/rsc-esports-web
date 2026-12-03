import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";

/** Interior page header: dark cinematic panel with angular accent. */
export function PageHero({
  eyebrow,
  title,
  lead,
  children,
}: {
  eyebrow: string;
  title: string;
  lead?: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="relative overflow-hidden border-b border-rsc-line bg-rsc-ink">
      <HeroBackdrop subtle />
      <Container className="relative py-20 sm:py-24">
        <Eyebrow className="mb-5">{eyebrow}</Eyebrow>
        <h1 className="max-w-4xl text-5xl leading-[0.95] sm:text-6xl lg:text-7xl">{title}</h1>
        {lead && <p className="mt-6 max-w-2xl text-lg leading-relaxed text-rsc-silver">{lead}</p>}
        {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
      </Container>
    </section>
  );
}

/**
 * Abstract "cinematic" backdrop drawn in CSS/SVG — a stand-in until RSC supplies
 * licensed team/operator photography (style guide §1). Photos placed here must
 * keep a dark overlay behind any text.
 */
export function HeroBackdrop({ subtle = false }: { subtle?: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div
        className="absolute inset-0"
        style={{
          background: subtle
            ? "radial-gradient(60% 80% at 85% 10%, rgb(109 53 168 / 0.28), transparent 70%)"
            : "radial-gradient(55% 70% at 78% 30%, rgb(109 53 168 / 0.45), transparent 70%), radial-gradient(40% 50% at 10% 100%, rgb(109 53 168 / 0.18), transparent 70%)",
        }}
      />
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #BFC3CC 1px, transparent 1px), linear-gradient(to bottom, #BFC3CC 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          maskImage: "linear-gradient(to bottom, black, transparent 85%)",
        }}
      />
      <svg
        className="absolute -right-24 bottom-0 h-full w-auto opacity-30"
        viewBox="0 0 400 600"
        preserveAspectRatio="xMaxYMax meet"
      >
        <path d="M400 0 L160 600 L230 600 L400 175 Z" fill="#6D35A8" opacity="0.5" />
        <path d="M400 210 L265 600 L300 600 L400 330 Z" fill="#B48BE0" opacity="0.35" />
      </svg>
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-rsc-ink to-transparent" />
    </div>
  );
}
