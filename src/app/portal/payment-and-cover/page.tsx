import type { Metadata } from "next"
import { PaymentAndCover } from "@/components/portal/PaymentAndCover"

export const metadata: Metadata = { title: "Payment and Cover | LifeCome Health" }

export default function PaymentAndCoverPage() {
  return <PaymentAndCover />
}
