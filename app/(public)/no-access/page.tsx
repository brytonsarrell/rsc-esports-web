import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { signOut } from "@/lib/auth/actions";

export const metadata: Metadata = { title: "No access", robots: { index: false } };

export default function NoAccessPage() {
  return (
    <Container className="flex justify-center py-24">
      <Card className="max-w-lg p-8 text-center">
        <h1 className="text-4xl">Members only</h1>
        <p className="mt-4 text-rsc-silver">
          Your account doesn’t currently have access to the RSC members area. If you think this is a
          mistake, contact RSC leadership on Discord.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <ButtonLink href="/" variant="secondary">
            Back to home
          </ButtonLink>
          <form action={signOut}>
            <button type="submit" className="h-11 px-4 text-sm text-rsc-muted hover:text-white">
              Sign out
            </button>
          </form>
        </div>
      </Card>
    </Container>
  );
}
