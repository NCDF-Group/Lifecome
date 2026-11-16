import type { Metadata } from "next"
import { SexualHealthPrivacy } from "@/components/portal/services/tests/SexualHealthPrivacy"

export const metadata: Metadata = { title: "How privacy works | LifeCome Health" }

export default function SexualHealthPrivacyPage() {
  return <SexualHealthPrivacy />
}
