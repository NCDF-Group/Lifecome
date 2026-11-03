import type { Metadata } from "next"
import { HelpAndSupport } from "@/components/portal/support/HelpAndSupport"

export const metadata: Metadata = { title: "Help & support | LifeCome Health" }

export default function HelpPage() {
  return <HelpAndSupport />
}
