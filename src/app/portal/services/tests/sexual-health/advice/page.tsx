import type { Metadata } from "next"
import { SexualHealthAdvice } from "@/components/portal/services/tests/SexualHealthAdvice"

export const metadata: Metadata = { title: "Get advice before testing | LifeCome Health" }

export default function SexualHealthAdvicePage() {
  return <SexualHealthAdvice />
}
