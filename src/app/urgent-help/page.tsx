import type { Metadata } from "next"
import { PublicShell } from "@/components/layout/PublicShell"
import { UrgentHelp } from "@/components/portal/support/UrgentHelp"
import { ROUTES } from "@/lib/constants"

export const metadata: Metadata = { title: "Urgent help | LifeCome Health" }

// Emergency guidance must never sit behind sign-in. Signed-in patients are sent to the portal's version.
export default function PublicUrgentHelpPage() {
  return (
    <PublicShell>
      <UrgentHelp homeHref={ROUTES.HOME} />
    </PublicShell>
  )
}
