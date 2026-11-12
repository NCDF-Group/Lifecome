import type { Metadata } from "next"
import { TestsHome } from "@/components/portal/services/tests/TestsHome"

export const metadata: Metadata = { title: "Tests & Health Checks | LifeCome Health" }

export default function TestsPage() {
  return <TestsHome />
}
