"use client"

import React, { useSyncExternalStore } from "react"
import { Asterisk, Calendar, CalendarPlus, FileText, HandHeart, Hospital, Leaf, ShieldCheck, Stethoscope, Video, Wallet } from "lucide-react"
import { useAuth } from "@/context/AuthContext"
import { ROUTES } from "@/lib/constants"
import { ActionRow, PageContainer, PageHeader, PrimaryActionLink, SectionHeading, type ActionItem } from "@/components/portal/ui"

const SERVICES: ActionItem[] = [
  { title: "GP", description: "Online, in-clinic & menopause care", href: ROUTES.PORTAL.BOOK, icon: Stethoscope, tone: "blue" },
  { title: "Care", description: "Professional care, built around you", href: `${ROUTES.PORTAL.SERVICES}/care`, icon: HandHeart, tone: "green" },
  { title: "Wellbeing", description: "Support, coaching & the shop", href: ROUTES.PORTAL.WELLBEING, icon: Leaf, tone: "green" },
  { title: "Tests & Health Checks", description: "Checks, laboratory tests & sexual health", href: ROUTES.PORTAL.TESTS, icon: Hospital, tone: "blue" },
  // INSURANCE PAUSED: Tests & Health Checks has taken the Insurance card's place. Uncomment to bring it back.
  // { title: "Insurance", description: "Explore cover & manage policies", href: `${ROUTES.PORTAL.SERVICES}/insurance`, icon: ShieldCheck, tone: "green" },
]

const NEXT_STEP: ActionItem = {
  title: "Book a GP appointment",
  description: "Choose a time that works for you",
  href: ROUTES.PORTAL.BOOK,
  icon: Video,
  tone: "blue",
}

const YOUR_HEALTH: ActionItem[] = [
  { title: "Visits & appointments", description: "Bookings across your services", href: ROUTES.PORTAL.APPOINTMENTS, icon: Calendar, tone: "blue" },
  { title: "Health records", description: "Consultation notes, referrals & results", href: ROUTES.PORTAL.RECORDS, icon: FileText, tone: "blue" },
  { title: "Membership & benefits", description: "Your plan and employer access", href: `${ROUTES.PORTAL.PROFILE}/membership`, icon: ShieldCheck, tone: "green" },
  // Also leads on to Pay per visit
  { title: "Payment and cover", description: "Every way to fund your care", href: ROUTES.PORTAL.PAYMENT_AND_COVER, icon: Wallet, tone: "green" },
]

const URGENT_HELP: ActionItem = {
  title: "Need urgent help?",
  description: "View emergency guidance.",
  href: ROUTES.PORTAL.URGENT_HELP,
  icon: Asterisk,
  tone: "red",
}

function getGreeting(hour: number) {
  if (hour < 12) return "Good morning"
  if (hour < 18) return "Good afternoon"
  return "Good evening"
}

// The greeting depends on the patient's own clock, so the server renders a neutral one
const noopSubscribe = () => () => {}
const useGreeting = () =>
  useSyncExternalStore(noopSubscribe, () => getGreeting(new Date().getHours()), () => "Welcome back")

export default function PatientDashboardPage() {
  const { user } = useAuth()
  const greeting = useGreeting()
  const firstName = user?.name && !user.name.includes("@") ? user.name.split(" ")[0] : ""

  return (
    <PageContainer className="max-w-[1200px] space-y-6 sm:space-y-7">
      <PageHeader
        eyebrow={`${greeting}${firstName ? `, ${firstName}` : ""}`}
        title="How can we help today?"
        description={
          <span className="block max-w-xl">Access quality healthcare, manage your appointments, and stay healthy with personalised care.</span>
        }
      />

      <section aria-label="Services" className="space-y-4 sm:space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          {SERVICES.map((item) => (
            <ActionRow key={item.href} item={item} size="lg" />
          ))}
        </div>
        <PrimaryActionLink href={ROUTES.PORTAL.BOOK} icon={CalendarPlus}>
          Book an appointment
        </PrimaryActionLink>
      </section>

      <section aria-labelledby="your-next-step" className="space-y-3">
        <SectionHeading id="your-next-step" title="Your next step" />
        <ActionRow item={NEXT_STEP} size="lg" />
      </section>

      <section aria-labelledby="your-health" className="space-y-3">
        <SectionHeading id="your-health" title="Your health, together" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          {YOUR_HEALTH.map((item) => (
            <ActionRow key={item.href} item={item} size="lg" />
          ))}
        </div>
      </section>

      <ActionRow item={URGENT_HELP} titleClassName="text-red-600" />
    </PageContainer>
  )
}
