import type { Metadata } from "next"
import { TestsHealthChecksContent } from "./TestsHealthChecksContent"

export const metadata: Metadata = {
  title: "Tests & Health Checks | LifeCome Health",
  description:
    "Clinician-led health checks and laboratory tests, including private sexual health testing, with reviewed results and a clear next step.",
}

export default function TestsHealthChecksPage() {
  return <TestsHealthChecksContent />
}
