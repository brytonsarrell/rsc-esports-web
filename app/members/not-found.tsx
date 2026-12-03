import { ButtonLink } from "@/components/ui/Button";

export default function MembersNotFound() {
  return (
    <div className="py-16 text-center">
      <p className="font-display text-sm font-semibold tracking-[0.3em] text-rsc-purple-tint uppercase">
        Error 404
      </p>
      <h1 className="mt-3 text-5xl">Page not found</h1>
      <p className="mx-auto mt-4 max-w-md text-rsc-silver">
        That page doesn’t exist or you don’t have access to it.
      </p>
      <ButtonLink href="/members" className="mt-8">
        Back to dashboard
      </ButtonLink>
    </div>
  );
}
