"use client"

import React from "react"
import Link from "next/link"
import { Check, Clock, HeartPulse, House, Info, Users, type LucideIcon } from "lucide-react"
import { actionButtonClass } from "@/components/portal/appointments/shared"
import { Notice } from "@/components/portal/messages/shared"
import { PageContainer, PageHeader } from "@/components/portal/ui"
import { CARE_SERVICES, type CareServiceInfo } from "@/lib/care"
import { ROUTES } from "@/lib/constants"
import { ServiceRow } from "../shared"
import { COORDINATOR_HREF } from "./shared"
import { CARD_GRID } from "@/components/portal/styles"

const ICONS: Record<string, LucideIcon> = {
  "personal-care": HeartPulse,
  "help-at-home": House,
  companionship: Users,
  "respite-support": Clock,
}

export function CareServicesList() {
  return (
    <PageContainer className="space-y-5">
      <PageHeader title="Support for everyday life" description="Explore the types of care we can arrange." />

      <ul className={CARD_GRID}>
        {CARE_SERVICES.map((service) => (
          <li key={service.slug}>
            <ServiceRow
              size="lg"
              item={{
                title: service.title,
                description: service.summary,
                href: `${ROUTES.PORTAL.CARE_SERVICES}/${service.slug}`,
                icon: ICONS[service.slug],
                tone: "blue",
              }}
            />
          </li>
        ))}
      </ul>

      <Notice icon={Info}>Not sure which you need? Request care and your coordinator will help you decide.</Notice>
    </PageContainer>
  )
}

export function CareServiceDetail({ service }: { service: CareServiceInfo }) {
  return (
    <PageContainer className="space-y-5">
      <PageHeader title={service.title} description={service.description} />

      <section aria-labelledby="care-service-steps">
        <h2 id="care-service-steps" className="sr-only">
          What happens next
        </h2>
        <ul className="space-y-2.5">
          {service.steps.map((step) => (
            <li key={step} className="flex items-center gap-2.5 text-sm sm:text-[15px] text-slate-600">
              <Check className="w-4 h-4 shrink-0 text-emerald-600" aria-hidden />
              {step}
            </li>
          ))}
        </ul>
      </section>

      <Notice icon={Info}>An assessment is needed before visits, availability and costs can be confirmed.</Notice>

      <div className="space-y-3">
        <Link
          href={`${ROUTES.PORTAL.CARE_REQUEST}?type=${service.supportType}`}
          className={actionButtonClass("primary", "justify-center")}
        >
          {service.requestLabel}
        </Link>
        <Link href={COORDINATOR_HREF} className={actionButtonClass("outline", "justify-center border-blue-200")}>
          Message the care team
        </Link>
      </div>
    </PageContainer>
  )
}
