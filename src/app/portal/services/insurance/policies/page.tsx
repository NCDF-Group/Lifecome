import type { Metadata } from "next"
import { MyPolicies } from "@/components/portal/services/insurance/Policies"

export const metadata: Metadata = { title: "My policies | LifeCome Health" }

export default function MyPoliciesPage() {
  return <MyPolicies />
}
