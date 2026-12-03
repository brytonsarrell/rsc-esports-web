import { Suspense } from "react";
import { Logo } from "@/components/brand/Logo";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { publicNav } from "@/content/site";
import { MobileMenu } from "./MobileMenu";
import { NavLinks, StaticNavLinks } from "./NavLinks";

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-rsc-line bg-rsc-black/90 backdrop-blur supports-[backdrop-filter]:bg-rsc-black/75">
      <Container className="relative flex h-18 items-center justify-between gap-6">
        <Logo />
        <nav aria-label="Main" className="hidden lg:block">
          <Suspense
            fallback={<StaticNavLinks items={publicNav} className="flex items-center gap-8" />}
          >
            <NavLinks items={publicNav} className="flex items-center gap-8" />
          </Suspense>
        </nav>
        <div className="hidden items-center gap-3 lg:flex">
          <ButtonLink href="/members" variant="ghost" size="sm">
            Member Login
          </ButtonLink>
          <ButtonLink href="/recruitment" size="sm">
            Join RSC
          </ButtonLink>
        </div>
        <Suspense fallback={null}>
          <MobileMenu
            items={publicNav}
            footer={
              <>
                <ButtonLink href="/recruitment">Join RSC</ButtonLink>
                <ButtonLink href="/members" variant="secondary">
                  Member Login
                </ButtonLink>
              </>
            }
          />
        </Suspense>
      </Container>
    </header>
  );
}
