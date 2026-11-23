import type { Metadata } from "next"
import { AccessibilitySettings } from "@/components/common/AccessibilitySettings"

export const metadata: Metadata = { title: "Accessibility | LifeCome Health" }

export default function AccessibilityPage() {
  return <AccessibilitySettings />
}
