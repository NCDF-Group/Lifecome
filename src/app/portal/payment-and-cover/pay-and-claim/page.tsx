import type { Metadata } from "next"
import { PayAndClaim } from "@/components/portal/services/insurance/CoverAndClaims"

export const metadata: Metadata = { title: "Pay and claim back | LifeCome Health" }

export default function PayAndClaimPage() {
  return <PayAndClaim />
}
