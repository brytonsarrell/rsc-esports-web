import type { Metadata } from "next";
import { Suspense } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { safeNextPath } from "@/lib/utils";
import { signInWithDiscord } from "./actions";
import { DevLoginForm } from "./DevLoginForm";

export const metadata: Metadata = { title: "Member Login", robots: { index: false } };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <Container className="flex justify-center py-20 sm:py-28">
      <Card className="w-full max-w-md p-8 sm:p-10">
        <div className="flex flex-col items-center text-center">
          <LogoMark className="h-14 w-12" />
          <h1 className="mt-6 text-4xl">Member login</h1>
          <p className="mt-3 text-rsc-silver">
            RSC uses Discord for sign-in. New here? Signing in starts your application.
          </p>
        </div>
        <Suspense fallback={<div className="mt-8 h-13" />}>
          <LoginOptions searchParams={searchParams} />
        </Suspense>
      </Card>
    </Container>
  );
}

async function LoginOptions({
  searchParams,
}: {
  searchParams: PageProps<"/login">["searchParams"];
}) {
  const params = await searchParams;
  const next = safeNextPath(typeof params.next === "string" ? params.next : undefined);
  const error = typeof params.error === "string" ? params.error : undefined;
  const devLogin = process.env.NEXT_PUBLIC_ENABLE_DEV_LOGIN === "true";

  return (
    <div className="mt-8 space-y-6">
      {error && (
        <p
          role="alert"
          className="border border-rsc-danger/40 bg-rsc-danger/10 px-4 py-3 text-sm text-rsc-danger"
        >
          Sign-in didn’t complete. Please try again.
        </p>
      )}
      <form action={signInWithDiscord}>
        <input type="hidden" name="next" value={next} />
        <Button type="submit" size="lg" className="w-full bg-[#5865F2] hover:bg-[#4752C4]">
          <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-current">
            <path d="M20.3 4.4A19.6 19.6 0 0 0 15.4 3l-.6 1.3a18 18 0 0 0-5.6 0L8.6 3a19.6 19.6 0 0 0-4.9 1.5C.6 9.1-.3 13.6.1 18a19.8 19.8 0 0 0 6 3l1.3-2.1a12.8 12.8 0 0 1-2-1l.5-.4a14 14 0 0 0 12.2 0l.5.4c-.6.4-1.3.7-2 1l1.3 2.1a19.7 19.7 0 0 0 6-3c.5-5.1-.8-9.5-3.6-13.6ZM8 15.3c-1.2 0-2.2-1.1-2.2-2.4S6.8 10.4 8 10.4s2.2 1.1 2.2 2.5S9.2 15.3 8 15.3Zm8 0c-1.2 0-2.2-1.1-2.2-2.4s1-2.5 2.2-2.5 2.2 1.1 2.2 2.5-1 2.4-2.2 2.4Z" />
          </svg>
          Continue with Discord
        </Button>
      </form>
      {devLogin && (
        <div className="border-t border-dashed border-rsc-line pt-6">
          <p className="mb-4 text-xs tracking-wider text-rsc-warning uppercase">
            Local development only
          </p>
          <DevLoginForm next={next} />
        </div>
      )}
    </div>
  );
}
