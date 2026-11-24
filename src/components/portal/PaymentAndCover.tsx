"use client"

import React from "react"
import { Check, Info, MessageSquareText } from "lucide-react"
import { Notice } from "@/components/portal/messages/shared"
import { PageContainer, PageHeader, type ActionItem } from "@/components/portal/ui"
import { ROUTES } from "@/lib/constants"
import { FUNDING_OPTIONS, type FundingOption } from "@/lib/funding"
import { ServiceRow } from "./services/shared"
import { CARD_GRID } from "@/components/portal/styles"

const toItem = ({ title, description, href, icon }: FundingOption): ActionItem => ({ title, description, href, icon, tone: "blue" })

/** Every way to fund care, in one place. Bookings that offer a choice use the same options. */
const OPTIONS: ActionItem[] = [
  toItem(FUNDING_OPTIONS.selfPay),
  toItem(FUNDING_OPTIONS.membership),
  toItem(FUNDING_OPTIONS.employer),
  toItem(FUNDING_OPTIONS.insurance),
  { title: "Check service cover", description: "Provider, service and authorisation checks", href: ROUTES.PORTAL.INSURANCE_CHECK_COVER, icon: Check, tone: "blue" },
  toItem(FUNDING_OPTIONS.payAndClaim),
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
      <Notice icon={Info}>Insurance is a payment route. LifeCome Health does not sell insurance through this app.</Notice>
    </PageContainer>
  )
}
