import { Suspense } from "react"
import type { Metadata } from "next"
import { InsuranceEnquirySent } from "@/components/portal/services/insurance/InsuranceEnquiry"

export const metadata: Metadata = { title: "Enquiry sent | LifeCome Health" }

export default function InsuranceEnquirySentPage() {
  return (
    <Suspense>
      <InsuranceEnquirySent />
    </Suspense>
  )
}
