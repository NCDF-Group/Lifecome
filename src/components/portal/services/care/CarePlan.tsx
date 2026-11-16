"use client"

import React from "react"
import Link from "next/link"
import { CalendarDays, FileHeart, Users } from "lucide-react"
import { SummaryList, actionButtonClass } from "@/components/portal/appointments/shared"
import { EmptyState, PageContainer, PageHeader } from "@/components/portal/ui"
import { ARRANGEMENT_STATUS_LABELS, formatPlanTime, formatVisitDays } from "@/lib/care"
import { ROUTES } from "@/lib/constants"
import { ServiceRow } from "../shared"
import { COORDINATOR_HREF, CareLoadState, StatusChip, useCareOverview } from "./shared"
import { CARD_GRID } from "@/components/portal/styles"

const TO_CONFIRM = "To be confirmed"

export function CarePlan() {
  const overview = useCareOverview()
  const { request, plan } = overview.data ?? { request: null, plan: null }

  return (
    <PageContainer className="space-y-5">
      <PageHeader title="Your care plan" description="Support designed around your preferences." />
      <CareLoadState resource={overview} label="Loading your care plan" />

      {overview.data && !plan && (
        <EmptyState
          icon={FileHeart}
          title="You don't have a care plan yet"
          description="Your plan appears here once you accept a care proposal from your coordinator."
          action={
            <Link href={request ? ROUTES.PORTAL.MY_CARE_REQUEST : ROUTES.PORTAL.CARE_REQUEST} className={actionButtonClass("primary", "justify-center px-5")}>
              {request ? "View your care request" : "Request care"}
            </Link>
          }
        />
      )}

      {plan && (
        <>
          <StatusChip tone={plan.status === "active" ? "green" : "grey"}>{ARRANGEMENT_STATUS_LABELS[plan.status]}</StatusChip>
          <SummaryList
            rows={[
              { label: "Recipient", value: request?.recipientName ?? TO_CONFIRM },
              { label: "Support", value: plan.serviceType ?? TO_CONFIRM },
              { label: "Schedule", value: formatVisitDays(plan.visitDays) ?? plan.schedule ?? TO_CONFIRM },
              { label: "Visit time", value: formatPlanTime(plan.visitStartTime, plan.visitDurationMinutes) ?? TO_CONFIRM },
              { label: "Coordinator", value: request?.coordinatorName ?? TO_CONFIRM },
            ]}
          />

          {request?.accessibilityNeeds && (
            <section aria-labelledby="plan-preferences" className="rounded-2xl border border-[#DDF2E4] bg-[#F1F9F4] p-4 sm:p-5">
              <h2 id="plan-preferences" className="text-lg font-bold text-slate-900">
                What matters to you
              </h2>
              <p className="mt-1.5 text-sm sm:text-[15px] text-slate-500 leading-relaxed whitespace-pre-line">
                {request.accessibilityNeeds}
              </p>
            </section>
          )}

          <div className={CARD_GRID}>
            <ServiceRow
              size="lg"
              item={{
                title: "View care visits",
                description: "Upcoming visits and completed notes",
                href: ROUTES.PORTAL.CARE_VISITS,
                icon: CalendarDays,
                tone: "blue",
              }}
            />
            <ServiceRow
              size="lg"
              item={{
                title: "Your care team",
                description: "Meet your coordinator and carers",
                href: ROUTES.PORTAL.CARE_TEAM,
                icon: Users,
                tone: "blue",
              }}
            />
          </div>

          <Link href={COORDINATOR_HREF} className={actionButtonClass("outline", "justify-center border-blue-200")}>
            Request a change
          </Link>
        </>
      )}
    </PageContainer>
  )
}
