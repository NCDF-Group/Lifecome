import type { Metadata } from "next"
import { MyTests } from "@/components/portal/services/tests/MyTests"

export const metadata: Metadata = { title: "My tests & results | LifeCome Health" }

export default function MyTestsPage() {
  return <MyTests />
}
