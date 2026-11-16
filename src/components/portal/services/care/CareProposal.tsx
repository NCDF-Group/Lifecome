"use client"

import React from "react"
import Link from "next/link"
import { FileClock, Info } from "lucide-react"
import { SummaryList, actionButtonClass } from "@/components/portal/appointments/shared"
import { Notice } from "@/components/portal/messages/shared"
import { EmptyState, PageContainer, PageHeader } from "@/components/portal/ui"
import { formatLongDate } from "@/lib/appointments"
import { ARRANGEMENT_STATUS_LABELS, formatPounds, formatVisitLength, formatVisits, type ArrangementStatus } from "@/lib/care"
import { ROUTES } from "@/lib/constants"
import { COORDINATOR_HREF, CareRequestFallback, StatusChip, useMyCareRequest, type ChipTone } from "./shared"

const TO_CONFIRM = "To be confirmed"
const ARRANGEMENT_TONES: Record<ArrangementStatus, ChipTone> = {
  review_pending: "amber",
  active: "green",
  paused: "grey",
  completed: "grey",
  cancelled: "grey",
}

export function CareProposal() {
  const resource = useMyCareRequest()
  const request = resource.data
  if (!request) return <CareRequestFallback resource={resource} />

  const arrangement = request.arrangement
  if (!arrangement) {
    return (
      <PageContainer narrow className="space-y-5">
        <PageHeader title="Your proposed care" description="Review the support, schedule and costs." />
        <EmptyState
          icon={FileClock}
          title="Your care proposal isn't ready yet"
          description="After your assessment, your coordinator will share the proposed support, schedule and costs here."
        />
        <Link href={COORDINATOR_HREF} className={actionButtonClass("outline", "justify-center border-blue-200")}>
          Message your coordinator
        </Link>
      </PageContainer>
    )
  }

  const forReview = arrangement.status === "review_pending"
  const rate = formatPounds(arrangement.hourlyRatePence)
  return (
    <PageContainer narrow className="space-y-5">
      <PageHeader
        title={forReview ? "Your proposed care" : "Your care arrangement"}
        description={forReview ? "Review the support, schedule and costs." : `Plan reference ${arrangement.planReference}`}
      />

      <StatusChip tone={ARRANGEMENT_TONES[arrangement.status]}>{ARRANGEMENT_STATUS_LABELS[arrangement.status]}</StatusChip>
      {/* Arrangements made before the structured terms existed only have the written descriptions */}
      <SummaryList
        rows={[
          { label: "Care service", value: arrangement.serviceType ?? TO_CONFIRM },
          { label: "Visits", value: formatVisits(arrangement.visitsPerWeek) ?? arrangement.schedule ?? TO_CONFIRM },
          { label: "Duration", value: formatVisitLength(arrangement.visitDurationMinutes) ?? TO_CONFIRM },
          { label: "Rate", value: rate ? `${rate} per hour` : (arrangement.charges ?? TO_CONFIRM) },
          { label: "Weekly total", value: formatPounds(arrangement.weeklyTotalPence) ?? TO_CONFIRM },
          { label: forReview ? "Proposed start" : "Start date", value: arrangement.startDate ? formatLongDate(arrangement.startDate) : TO_CONFIRM },
        ]}
      />

      {forReview && (
        <Notice icon={Info}>
          Nothing is agreed until you accept the care agreement. Your care provider will confirm the final schedule, costs
          and contract terms in it.
        </Notice>
      )}

      <div className="space-y-3">
        <Link href={ROUTES.PORTAL.CARE_AGREEMENT} className={actionButtonClass("primary", "justify-center")}>
          {forReview ? "Review care agreement" : "View care agreement"}
        </Link>
        <Link href={COORDINATOR_HREF} className={actionButtonClass("outline", "justify-center border-blue-200")}>
          Ask for a change
        </Link>
      </div>
    </PageContainer>
  )
}
