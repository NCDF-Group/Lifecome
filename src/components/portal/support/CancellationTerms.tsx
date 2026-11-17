"use client"

import { CalendarX, CreditCard, FileText, FlaskConical, Leaf, MessageSquareText, Package, Stethoscope, type LucideIcon } from "lucide-react"
import { ActionRow, IconBadge, PageContainer, PageHeader } from "@/components/portal/ui"
import { Notice } from "@/components/portal/messages/shared"
import { ROUTES } from "@/lib/constants"

const PAYMENT_SUPPORT = `${ROUTES.PORTAL.NEW_MESSAGE}?team=support&topic=booking_payments`

/**
 * How cancelling, rescheduling and refunds work across LifeCome services. Fees and notice periods
 * are service-specific and are shown when the patient books, so this page explains the process and
 * points back to those booking terms rather than restating figures.
 */
const SECTIONS: { icon: LucideIcon; title: string; points: string[] }[] = [
  {
    icon: FileText,
    title: "The terms shown when you booked apply",
    points: [
      "Each service shows its price and any cancellation terms before you confirm.",
      "If you cancel, the terms that were shown when you booked are the ones that apply.",
    ],
  },
  {
    icon: Stethoscope,
    title: "GP appointments",
    points: [
      "You can cancel or reschedule an upcoming appointment from Your visits.",
      "Once an appointment has started or finished, it can no longer be cancelled online.",
    ],
  },
  {
    icon: Leaf,
    title: "Wellbeing sessions",
    points: [
      "You can cancel or reschedule an upcoming session from My sessions.",
      "Once a session has started or finished, it can no longer be cancelled online.",
    ],
  },
  {
    icon: FlaskConical,
    title: "Tests and health checks",
    points: [
      "To change or cancel a booked check, send a request from the test in My tests & results.",
      "The bookings team confirms the change with you and arranges any refund that applies.",
    ],
  },
  {
    icon: Package,
    title: "Wellbeing shop orders",
    points: [
      "Items can be returned once your order has been dispatched. Request a return from the order in My orders.",
      "The team reviews each return request and lets you know the outcome.",
    ],
  },
  {
    icon: CreditCard,
    title: "Payments and refunds",
    points: [
      "Card payments are taken on Stripe's secure page. If you leave that page before paying, nothing is charged.",
      "Approved refunds go back to the card you paid with. Your bank may take a few working days to show them.",
    ],
  },
]

export function CancellationTerms() {
  return (
    <PageContainer narrow className="space-y-5">
      <PageHeader title="Cancellation terms" description="How cancelling, rescheduling and refunds work across LifeCome services." />

      <ul className="space-y-3" aria-label="Cancellation terms by service">
        {SECTIONS.map(({ icon, title, points }) => (
          <li key={title} className="flex items-start gap-3.5 rounded-2xl border border-slate-200 bg-white p-4">
            <IconBadge icon={icon} tone="blue" variant="tinted" />
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900">{title}</h2>
              <ul className="mt-1 space-y-1.5">
                {points.map((point) => (
                  <li key={point} className="text-sm sm:text-[15px] text-slate-500 leading-relaxed">
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ul>

      <Notice icon={CalendarX}>
        If you can&rsquo;t attend and can&rsquo;t cancel online, message the bookings team as soon as you can so the time can be offered to someone else.
      </Notice>

      <div className="space-y-3">
        <ActionRow
          iconVariant="circle"
          item={{ title: "Your visits", description: "Cancel or reschedule a GP appointment", href: ROUTES.PORTAL.APPOINTMENTS, icon: Stethoscope, tone: "blue" }}
        />
        <ActionRow
          iconVariant="circle"
          item={{ title: "Ask about a cancellation or refund", description: "Message the bookings and payments team", href: PAYMENT_SUPPORT, icon: MessageSquareText, tone: "blue" }}
        />
        <ActionRow
          iconVariant="circle"
          item={{ title: "Terms of use", description: "The full terms for using LifeCome Health", href: ROUTES.TERMS, icon: FileText, tone: "blue" }}
        />
      </div>
    </PageContainer>
  )
}
