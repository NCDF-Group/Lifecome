import type { Metadata } from "next"
import { UrgentHelp } from "@/components/portal/support/UrgentHelp"

export const metadata: Metadata = { title: "Urgent help | LifeCome Health" }

export default function UrgentHelpPage() {
  return <UrgentHelp />
}
