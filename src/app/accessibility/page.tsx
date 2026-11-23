import type { Metadata } from "next"
import { AccessibilitySettings } from "@/components/common/AccessibilitySettings"
import { PublicShell } from "@/components/layout/PublicShell"

export const metadata: Metadata = { title: "Accessibility | LifeCome Health" }

// The preferences are kept on this device, so they work before signing in too.
// Signed-in patients are sent to the portal's version.
export default function PublicAccessibilityPage() {
  return (
    <PublicShell>
      <AccessibilitySettings />
    </PublicShell>
  )
}
