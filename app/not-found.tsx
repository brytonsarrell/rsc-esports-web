import { LogoMark } from "@/components/brand/Logo";
import { ButtonLink } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <main
      id="main"
      className="flex flex-1 flex-col items-center justify-center px-4 py-24 text-center"
    >
      <LogoMark className="h-14 w-12" />
      <p className="mt-8 font-display text-sm font-semibold tracking-[0.3em] text-rsc-purple-tint uppercase">
        Error 404
      </p>
      <h1 className="mt-3 text-5xl">Page not found</h1>
      <p className="mt-4 max-w-md text-rsc-silver">
        That page doesn’t exist or you don’t have access to it.
      </p>
      <ButtonLink href="/" className="mt-8">
        Back to home
      </ButtonLink>
    </main>
  );
}
