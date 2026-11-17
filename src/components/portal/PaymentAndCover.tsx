"use client"

import React from "react"
import { CreditCard, MessageSquareText, Star, Users } from "lucide-react"
// INSURANCE PAUSED: Check, FileText and ShieldCheck are used by the paused insurance options below
import { PageContainer, PageHeader, type ActionItem } from "@/components/portal/ui"
import { ROUTES } from "@/lib/constants"
import { ServiceRow } from "./services/shared"
import { CARD_GRID } from "@/components/portal/styles"

const HUB = ROUTES.PORTAL.PAYMENT_AND_COVER
const MEMBERSHIP = `${ROUTES.PORTAL.PROFILE}/membership`

/** Every way to fund care, in one place. */
const OPTIONS: ActionItem[] = [
  { title: "Self-pay", description: "Review your fee before confirming", href: `${HUB}/self-pay`, icon: CreditCard, tone: "blue" },
  { title: "Membership benefits", description: "Check what your plan includes", href: `${MEMBERSHIP}/lifecome`, icon: Star, tone: "blue" },
  { title: "Employer benefits", description: "Check your employer's entitlement", href: `${MEMBERSHIP}/employer`, icon: Users, tone: "blue" },
  // INSURANCE PAUSED: these routes have no pages until insurance returns. Uncomment (and the icon imports) to bring them back.
  // { title: "Use existing insurance", description: "Link your policy and request a cover check", href: ROUTES.PORTAL.INSURANCE_LINK, icon: ShieldCheck, tone: "blue" },
  // { title: "Check service cover", description: "Provider, service and authorisation checks", href: ROUTES.PORTAL.INSURANCE_CHECK_COVER, icon: Check, tone: "blue" },
  // { title: "Pay and claim back", description: "Receipt support; reimbursement is not guaranteed", href: `${HUB}/pay-and-claim`, icon: FileText, tone: "blue" },
  {
    title: "Payment and cover support",
    description: "Help with your funding route",
    href: `${ROUTES.PORTAL.NEW_MESSAGE}?team=support&topic=booking_payments`,
    icon: MessageSquareText,
    tone: "blue",
  },
]

export function PaymentAndCover() {
  return (
    <PageContainer className="space-y-5">
      <PageHeader title="Payment and Cover" description="Choose how to fund your care. Eligibility is checked for each service." />
      <ul className={CARD_GRID}>
        {OPTIONS.map((item) => (
          <li key={item.title}>
            <ServiceRow item={item} size="lg" />
          </li>
        ))}
      </ul>
    </PageContainer>
  )
}
