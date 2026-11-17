"use client"

import { FileText, FlaskConical, Leaf, Lock, Package, Receipt, ShoppingBag, Stethoscope } from "lucide-react"
import { Notice } from "@/components/portal/messages/shared"
import { PageContainer, PageHeader, SectionHeading, type ActionItem } from "@/components/portal/ui"
import { CARD_GRID } from "@/components/portal/styles"
import { ROUTES } from "@/lib/constants"
import { ServiceRow } from "./services/shared"

/** Each self-pay service shows its own fee and takes payment in its own booking or checkout. */
const SERVICES: ActionItem[] = [
  { title: "GP appointments", description: "The consultation fee is shown before you confirm", href: ROUTES.PORTAL.BOOK, icon: Stethoscope, tone: "blue" },
  { title: "Tests and health checks", description: "See the fee, then pay by card when you book", href: ROUTES.PORTAL.TESTS, icon: FlaskConical, tone: "blue" },
  { title: "Wellbeing sessions", description: "The session fee is shown before you confirm", href: ROUTES.PORTAL.WELLBEING, icon: Leaf, tone: "blue" },
  { title: "Wellbeing shop", description: "Pay by card at checkout", href: ROUTES.PORTAL.SHOP, icon: ShoppingBag, tone: "blue" },
]

const PAYMENTS: ActionItem[] = [
  { title: "My orders", description: "Shop orders, receipts and returns", href: ROUTES.PORTAL.SHOP_ORDERS, icon: Package, tone: "blue" },
  { title: "My tests & results", description: "Booked checks and their payment", href: ROUTES.PORTAL.MY_TESTS, icon: Receipt, tone: "blue" },
  { title: "Cancellation terms", description: "How cancellations and refunds work", href: ROUTES.PORTAL.CANCELLATION_TERMS, icon: FileText, tone: "blue" },
]

export function SelfPay() {
  return (
    <PageContainer className="space-y-6">
      <PageHeader title="Self-pay" description="Pay for a service yourself. You'll always see the fee before you confirm." />

      <Notice icon={Lock}>Card payments are taken on Stripe&rsquo;s secure page. LifeCome never sees or stores your card details.</Notice>

      <section className="space-y-3">
        <SectionHeading title="Choose a service" />
        <ul className={CARD_GRID}>
          {SERVICES.map((item) => (
            <li key={item.title}>
              <ServiceRow item={item} size="lg" />
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <SectionHeading title="Your payments" />
        <ul className={CARD_GRID}>
          {PAYMENTS.map((item) => (
            <li key={item.title}>
              <ServiceRow item={item} size="lg" />
            </li>
          ))}
        </ul>
      </section>
    </PageContainer>
  )
}
