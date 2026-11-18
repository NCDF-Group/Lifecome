import { Suspense } from "react"
import type { Metadata } from "next"
import { CheckCover } from "@/components/portal/services/insurance/CoverAndClaims"

export const metadata: Metadata = { title: "Check your service cover | LifeCome Health" }

export default function CheckCoverPage() {
  return (
    <Suspense>
      <CheckCover />
    </Suspense>
  )
}
