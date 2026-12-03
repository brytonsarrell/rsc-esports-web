import { DivisionView, divisionMetadata } from "@/components/public/DivisionView";

export const metadata = divisionMetadata("rainbow-six-siege");

export default function Page() {
  return <DivisionView slug="rainbow-six-siege" />;
}
