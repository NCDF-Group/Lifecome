"use client"

import React from "react"
import Link from "next/link"
import { CalendarDays, Clock, FileText, HeartPulse, Info, Users } from "lucide-react"
import { Notice } from "@/components/portal/messages/shared"
import { PRIMARY_BUTTON } from "@/components/portal/styles"
import { PageContainer, PageHeader, SectionHeading, type ActionItem } from "@/components/portal/ui"
import { ROUTES } from "@/lib/constants"
import { cn } from "@/lib/utils"
import { ServiceRow } from "../shared"
import { CARD_GRID } from "@/components/portal/styles"


const EXPLORE: ActionItem = {
  title: "Explore care services",
  description: "See the types of support available",
  href: ROUTES.PORTAL.CARE_SERVICES,
  icon: HeartPulse,
  tone: "blue",
}

const YOUR_CARE: ActionItem[] = [
  { title: "My care request", description: "Follow your assessment and next steps", href: ROUTES.PORTAL.MY_CARE_REQUEST, icon: Clock, tone: "blue" },
  { title: "My care plan", description: "Agreed support and preferences", href: ROUTES.PORTAL.CARE_PLAN, icon: FileText, tone: "blue" },
  { title: "Care visits", description: "Your upcoming visits and visit notes", href: ROUTES.PORTAL.CARE_VISITS, icon: CalendarDays, tone: "blue" },
  { title: "My care team", description: "The people supporting you", href: ROUTES.PORTAL.CARE_TEAM, icon: Users, tone: "blue" },
]

export function CareHome() {
  return (
    <PageContainer className="space-y-5">
      <PageHeader
        eyebrow={<span className="text-xs sm:text-[13px] font-bold uppercase tracking-wider text-emerald-700">Professional care</span>}
        title="Care that feels personal"
        description="Professional support, built around your everyday life."
      />

      <section aria-labelledby="care-start" className="rounded-2xl border border-[#DDF2E4] bg-[#F1F9F4] p-4 sm:p-5">
        <h2 id="care-start" className="text-lg font-bold text-slate-900">
          Let&rsquo;s understand what you need
        </h2>
        <p className="mt-1.5 text-sm sm:text-[15px] text-slate-500 leading-relaxed">
          Start with a care request. A coordinator will discuss your needs and arrange an assessment.
        </p>
      </section>

      <Link href={ROUTES.PORTAL.CARE_REQUEST} className={cn(PRIMARY_BUTTON, "flex items-center justify-center px-4")}>
        Request care
      </Link>

      <ServiceRow item={EXPLORE} size="lg" />

      <section aria-labelledby="your-care" className="space-y-3 pt-2">
        <SectionHeading id="your-care" title="Your care" />
        <ul className={CARD_GRID}>
          {YOUR_CARE.map((item) => (
            <li key={item.title}>
              <ServiceRow item={item} size="lg" />
            </li>
          ))}
        </ul>
      </section>

      <Notice icon={Info}>Availability and care arrangements are confirmed after your assessment.</Notice>
    </PageContainer>
  )
}
