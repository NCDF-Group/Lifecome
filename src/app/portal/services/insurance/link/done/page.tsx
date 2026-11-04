import { Suspense } from "react"
import type { Metadata } from "next"
import { PolicyLinked } from "@/components/portal/services/insurance/Policies"

export const metadata: Metadata = { title: "Policy linked | LifeCome Health" }

export default function PolicyLinkedPage() {
  return (
    <Suspense>
      <PolicyLinked />
    </Suspense>
  )
}
