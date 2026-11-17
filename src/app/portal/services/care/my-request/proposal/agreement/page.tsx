import type { Metadata } from "next"
import { CareAgreement } from "@/components/portal/services/care/CareAgreement"

export const metadata: Metadata = { title: "Care agreement | LifeCome Health" }

export default function CareAgreementPage() {
  return <CareAgreement />
}
