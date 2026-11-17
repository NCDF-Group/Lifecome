import type { Metadata } from "next"
import { SelfPay } from "@/components/portal/SelfPay"

export const metadata: Metadata = { title: "Self-pay | LifeCome Health" }

export default function SelfPayPage() {
  return <SelfPay />
}
