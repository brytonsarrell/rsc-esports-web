import Link from "next/link";
import { cacheLife } from "next/cache";
import { Logo } from "@/components/brand/Logo";
import { Container } from "@/components/ui/Container";
import { foundingYear, publicNav, site, socialLinks } from "@/content/site";

/** Social/platform links live here only — there is no social-media page (style guide §2). */
export async function Footer() {
  "use cache";
  cacheLife("days");
  const year = new Date().getFullYear();
  const est = foundingYear();

  return (
    <footer className="mt-auto border-t border-rsc-line bg-rsc-ink">
      <Container className="grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-xs text-sm leading-relaxed text-rsc-muted">
            Competitive Call of Duty and Rainbow Six Siege. Professional, disciplined, and built to
            grow.
          </p>
          {est && <p className="text-xs tracking-[0.25em] text-rsc-silver uppercase">Est. {est}</p>}
        </div>

        <FooterColumn title="Explore">
          {publicNav.map((item) => (
            <FooterLink key={item.href} href={item.href}>
              {item.label}
            </FooterLink>
          ))}
        </FooterColumn>

        <FooterColumn title="Members">
          <FooterLink href="/members">Member Login</FooterLink>
          <FooterLink href="/apply">Apply to Join</FooterLink>
          <FooterLink href="/privacy">Privacy</FooterLink>
        </FooterColumn>

        <FooterColumn title="Follow RSC">
          {socialLinks.map((link) =>
            link.href ? (
              <li key={link.label}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-rsc-silver hover:text-white"
                >
                  {link.label}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            ) : (
              <li
                key={link.label}
                className="text-sm text-rsc-muted"
                title="Official link not configured yet"
              >
                {link.label} <span className="text-xs">(link pending)</span>
              </li>
            ),
          )}
        </FooterColumn>
      </Container>
      <div className="border-t border-rsc-line">
        <Container className="flex flex-col gap-2 py-5 text-xs text-rsc-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {site.name}. All rights reserved.
          </p>
          <p>Call of Duty and Rainbow Six Siege are trademarks of their respective owners.</p>
        </Container>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-4 text-sm tracking-[0.2em] text-white">{title}</h2>
      <ul className="space-y-2.5">{children}</ul>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="text-sm text-rsc-silver hover:text-white">
        {children}
      </Link>
    </li>
  );
}
