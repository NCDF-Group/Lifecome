import type { Metadata } from "next"
import { CareProposal } from "@/components/portal/services/care/CareProposal"

export const metadata: Metadata = { title: "Your proposed care | LifeCome Health" }

export default function CareProposalPage() {
  return <CareProposal />
}
