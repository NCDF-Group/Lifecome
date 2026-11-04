import type { Metadata } from "next"
import { LinkPolicy } from "@/components/portal/services/insurance/Policies"

export const metadata: Metadata = { title: "Link your policy | LifeCome Health" }

export default function LinkPolicyPage() {
  return <LinkPolicy />
}
