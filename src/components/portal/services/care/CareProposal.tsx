"use client"

import React from "react"
import Link from "next/link"
import { FileClock, Info } from "lucide-react"
import { SummaryList, actionButtonClass } from "@/components/portal/appointments/shared"
import { Notice } from "@/components/portal/messages/shared"
import { EmptyState, PageContainer, PageHeader } from "@/components/portal/ui"
import { formatLongDate } from "@/lib/appointments"
import { PROPOSAL_STATUS_LABELS, formatHours, formatMoney, formatVisits, type ProposalStatus } from "@/lib/care"
import { ROUTES } from "@/lib/constants"
import { CareRequestFallback, StatusChip, coordinatorHref, useMyCareRequest, type ChipTone } from "./shared"

const TO_CONFIRM = "To be confirmed"
const PROPOSAL_TONES: Record<ProposalStatus, ChipTone> = { for_review: "amber", accepted: "green", change_requested: "blue" }

export function CareProposal() {
  const resource = useMyCareRequest()
  const request = resource.data
  if (!request) return <CareRequestFallback resource={resource} />

  const { proposal } = request
  const rate = proposal && formatMoney(proposal.hourlyRateMinor, proposal.currency)
  return (
    <PageContainer className="space-y-5">
      <PageHeader title="Your proposed care" description="Review the support, schedule and costs." />

      {proposal ? (
        <>
          <StatusChip tone={PROPOSAL_TONES[proposal.status]}>{PROPOSAL_STATUS_LABELS[proposal.status]}</StatusChip>
          <SummaryList
            rows={[
              { label: "Care service", value: proposal.serviceName ?? TO_CONFIRM },
              { label: "Visits", value: formatVisits(proposal.visitsPerWeek) ?? TO_CONFIRM },
              { label: "Duration", value: formatHours(proposal.hoursPerVisit) ?? TO_CONFIRM },
              { label: "Rate", value: rate ? `${rate} per hour` : TO_CONFIRM },
              { label: "Weekly total", value: formatMoney(proposal.weeklyTotalMinor, proposal.currency) ?? TO_CONFIRM },
              { label: "Proposed start", value: proposal.proposedStartDate ? formatLongDate(proposal.proposedStartDate) : TO_CONFIRM },
            ]}
          />
          <Notice icon={Info}>
            Nothing is agreed until you accept the care agreement. Your care provider will confirm the final schedule,
            costs and contract terms in it.
          </Notice>
          <div className="space-y-3">
            <Link href={`${ROUTES.PORTAL.CARE_PROPOSAL}/agreement`} className={actionButtonClass("primary", "justify-center")}>
              Review care agreement
            </Link>
            <Link href={coordinatorHref(request)} className={actionButtonClass("outline", "justify-center border-blue-200")}>
              Ask for a change
            </Link>
          </div>
        </>
      ) : (
        <>
          <EmptyState
            icon={FileClock}
            title="Your care proposal isn't ready yet"
            description="After your assessment, your coordinator will share the proposed support, schedule and costs here."
          />
          <Link href={coordinatorHref(request)} className={actionButtonClass("outline", "justify-center border-blue-200")}>
            Message your coordinator
          </Link>
        </>
      )}
    </PageContainer>
  )
}
