import { Suspense } from "react"
import type { Metadata } from "next"
import { InsuranceEnquiry } from "@/components/portal/services/insurance/InsuranceEnquiry"

export const metadata: Metadata = { title: "Insurance enquiry | LifeCome Health" }

export default function InsuranceEnquiryPage() {
  return (
    <Suspense>
      <InsuranceEnquiry />
    </Suspense>
  )
}
