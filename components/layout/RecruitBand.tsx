import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

export function RecruitBand({
  title = "Ready to report in?",
  cta = "Join RSC",
}: {
  title?: string;
  cta?: string;
}) {
  return (
    <section className="relative overflow-hidden border-t border-rsc-line bg-rsc-purple-deep">
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(110deg, #111018 0%, #111018 35%, rgb(109 53 168 / 0.85) 100%)",
        }}
      />
      <Container className="relative flex flex-col items-start justify-between gap-8 py-16 md:flex-row md:items-center">
        <div>
          <h2 className="text-4xl leading-none sm:text-5xl">{title}</h2>
          <p className="mt-3 max-w-xl text-rsc-silver">
            Applications are reviewed by RSC leadership. Sign in with Discord to start.
          </p>
        </div>
        <ButtonLink href="/recruitment" size="lg" variant="light">
          {cta}
        </ButtonLink>
      </Container>
    </section>
  );
}
