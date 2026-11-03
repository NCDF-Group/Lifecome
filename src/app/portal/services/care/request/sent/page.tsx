import { Suspense } from "react"
import type { Metadata } from "next"
import { CareRequestSent } from "@/components/portal/services/care/CareRequestSent"

export const metadata: Metadata = { title: "Care request sent | LifeCome Health" }

export default function CareRequestSentPage() {
  return (
    <Suspense>
      <CareRequestSent />
    </Suspense>
  )
}
