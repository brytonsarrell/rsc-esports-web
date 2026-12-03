import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { applicationQuestions } from "@/content/recruitment";
import { getViewer } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/lib/auth/actions";
import { ApplicationForm } from "./ApplicationForm";

export const metadata: Metadata = { title: "Apply", robots: { index: false } };

export default function ApplyPage() {
  return (
    <Container className="py-16 sm:py-20">
      <div className="mx-auto max-w-2xl">
        <Eyebrow className="mb-4">Recruitment</Eyebrow>
        <h1 className="text-5xl leading-none">Apply to RSC</h1>
        <Suspense fallback={<p className="mt-8 text-rsc-muted">Loading your application…</p>}>
          <ApplyContent />
        </Suspense>
      </div>
    </Container>
  );
}

async function ApplyContent() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/apply");
  if (viewer.status === "approved") redirect("/members");
  if (viewer.status === "removed") redirect("/no-access");

  const supabase = await createClient();
  const [{ data: application }, { data: divisions }] = await Promise.all([
    supabase
      .from("applications")
      .select("status, created_at")
      .eq("user_id", viewer.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase.from("divisions").select("id, name").eq("active", true).order("sort"),
  ]);

  const signOutButton = (
    <form action={signOut} className="mt-8">
      <button
        type="submit"
        className="text-sm text-rsc-muted underline-offset-4 hover:text-white hover:underline"
      >
        Sign out
      </button>
    </form>
  );

  if (viewer.status === "rejected") {
    return (
      <Card className="mt-8 p-8">
        <Badge tone="danger">Not accepted</Badge>
        <h2 className="mt-4 text-3xl">Thanks for your interest</h2>
        <p className="mt-3 leading-relaxed text-rsc-silver">
          Your application wasn’t accepted this time. If you think this was a mistake, reach out to
          RSC leadership on Discord.
        </p>
        {signOutButton}
      </Card>
    );
  }

  if (application?.status === "pending") {
    return (
      <Card className="mt-8 p-8">
        <Badge tone="purple">Under review</Badge>
        <h2 className="mt-4 text-3xl">Application received</h2>
        <p className="mt-3 leading-relaxed text-rsc-silver">
          Thanks, <span className="font-semibold text-white">{viewer.username}</span>. RSC
          leadership is reviewing your application. Once you’re approved, signing in will take you
          straight to the members area.
        </p>
        {signOutButton}
      </Card>
    );
  }

  return (
    <>
      <p className="mt-4 mb-10 text-lg text-rsc-silver">
        Signed in as <span className="font-semibold text-white">{viewer.username}</span>. Answer a
        few questions and RSC leadership will review your application.
      </p>
      <ApplicationForm
        username={viewer.username}
        divisions={divisions ?? []}
        questions={applicationQuestions}
      />
      {signOutButton}
    </>
  );
}
