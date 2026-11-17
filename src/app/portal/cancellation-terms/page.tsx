import type { Metadata } from "next"
import { CancellationTerms } from "@/components/portal/support/CancellationTerms"

export const metadata: Metadata = { title: "Cancellation terms | LifeCome Health" }

export default function CancellationTermsPage() {
  return <CancellationTerms />
}
