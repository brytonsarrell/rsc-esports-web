import type { Metadata } from "next";
import { VoiceProvider } from "@/components/channels/VoiceProvider";
import { MembersHeader } from "@/components/members/MembersHeader";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = {
  title: { default: "Members", template: "%s | RSC Members" },
  robots: { index: false, follow: false },
};

/**
 * Members-only shell. The header streams the viewer-specific parts; each page
 * calls requireMember() (server-side) and sits inside ./loading.tsx's Suspense.
 * VoiceProvider keeps a voice call connected while members move between pages.
 */
export default function MembersLayout({ children }: LayoutProps<"/members">) {
  return (
    <VoiceProvider>
      <MembersHeader />
      <main id="main" className="flex-1">
        <Container className="py-10 sm:py-12">{children}</Container>
      </main>
      <footer className="border-t border-rsc-line">
        <Container className="flex flex-col gap-2 py-6 text-xs text-rsc-muted sm:flex-row sm:justify-between">
          <p>RSC members area. Profiles and team information are visible to members only.</p>
          <p>Media and reports are handled in Discord.</p>
        </Container>
      </footer>
    </VoiceProvider>
  );
}
