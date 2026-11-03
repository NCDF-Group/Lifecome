import { Suspense } from "react"
import type { Metadata } from "next"
import { CareRequest } from "@/components/portal/services/care/CareRequest"
import { LoadingCards } from "@/components/portal/ui"

export const metadata: Metadata = { title: "Request care | LifeCome Health" }

export default function CareRequestPage() {
  return (
    <Suspense fallback={<LoadingCards count={3} label="Loading your care request" />}>
      <CareRequest />
    </Suspense>
  )
}
