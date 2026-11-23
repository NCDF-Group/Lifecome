import type { Metadata } from "next"
import { PublicShell } from "@/components/layout/PublicShell"
import { HelpAndSupport } from "@/components/portal/support/HelpAndSupport"

export const metadata: Metadata = { title: "Help & support | LifeCome Health" }

// Opened from the sign-in pages and the public site; signed-in patients are sent to the portal's version
export default function PublicHelpPage() {
  return (
    <PublicShell>
      <HelpAndSupport signedIn={false} />
    </PublicShell>
  )
}
