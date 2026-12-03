import { DivisionView, divisionMetadata } from "@/components/public/DivisionView";

export const metadata = divisionMetadata("call-of-duty");

export default function Page() {
  return <DivisionView slug="call-of-duty" />;
}
