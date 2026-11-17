"use client"

import React, { useState } from "react"
import Link from "next/link"
import { CheckCircle2, FileClock, Info } from "lucide-react"
import { SummaryList, actionButtonClass } from "@/components/portal/appointments/shared"
import { CheckboxField } from "@/components/portal/booking/shared"
import { Notice } from "@/components/portal/messages/shared"
import { EmptyState, PageContainer, PageHeader } from "@/components/portal/ui"
import { getApiErrorMessage } from "@/lib/api-client"
import { formatLongDate } from "@/lib/appointments"
import { formatPlanTime, formatPounds, formatVisitDays, formatVisitLength, formatVisits, type CareArrangement } from "@/lib/care"
import { ROUTES } from "@/lib/constants"
import { careService } from "@/services/care.service"
import { COORDINATOR_HREF, CareRequestFallback, useMyCareRequest } from "./shared"

const TO_CONFIRM = "To be confirmed"

const agreementRows = (arrangement: CareArrangement) => {
  const rate = formatPounds(arrangement.hourlyRatePence)
  return [
    { label: "Plan reference", value: arrangement.planReference },
    { label: "Care provider", value: arrangement.provider ?? TO_CONFIRM },
    { label: "Care service", value: arrangement.serviceType ?? TO_CONFIRM },
    { label: "Visits", value: formatVisits(arrangement.visitsPerWeek) ?? arrangement.schedule ?? TO_CONFIRM },
    { label: "Visit days", value: formatVisitDays(arrangement.visitDays) ?? TO_CONFIRM },
    { label: "Visit time", value: formatPlanTime(arrangement.visitStartTime, arrangement.visitDurationMinutes) ?? TO_CONFIRM },
    { label: "Duration", value: formatVisitLength(arrangement.visitDurationMinutes) ?? TO_CONFIRM },
    { label: "Rate", value: rate ? `${rate} per hour` : (arrangement.charges ?? TO_CONFIRM) },
    { label: "Weekly total", value: formatPounds(arrangement.weeklyTotalPence) ?? TO_CONFIRM },
    { label: "Funding", value: arrangement.fundingBasis ?? TO_CONFIRM },
    { label: "Start date", value: arrangement.startDate ? formatLongDate(arrangement.startDate) : TO_CONFIRM },
    { label: "Review date", value: arrangement.reviewDate ? formatLongDate(arrangement.reviewDate) : TO_CONFIRM },
    ...(arrangement.careTeamContact ? [{ label: "Care team contact", value: arrangement.careTeamContact }] : []),
  ]
}

export function CareAgreement() {
  const resource = useMyCareRequest()
  const [agreed, setAgreed] = useState(false)
  const [isAccepting, setIsAccepting] = useState(false)
  const [acceptError, setAcceptError] = useState<string | null>(null)
  const [acceptedNow, setAcceptedNow] = useState(false)

  const request = resource.data
  if (!request) return <CareRequestFallback resource={resource} />

  const arrangement = request.arrangement
  if (!arrangement) {
    return (
      <PageContainer narrow className="space-y-5">
        <PageHeader title="Care agreement" description="The terms of your care package." />
        <EmptyState
          icon={FileClock}
          title="Your care agreement isn't ready yet"
          description="After your assessment, your coordinator will share the proposed care and its agreement here."
        />
        <Link href={COORDINATOR_HREF} className={actionButtonClass("outline", "justify-center border-blue-200")}>
          Message your coordinator
        </Link>
      </PageContainer>
    )
  }

  const forReview = arrangement.status === "review_pending" && !acceptedNow

  const accept = async () => {
    setAcceptError(null)
    setIsAccepting(true)
    try {
      await careService.acceptArrangement(arrangement.id)
      setAcceptedNow(true)
      resource.reload()
    } catch (cause) {
      setAcceptError(getApiErrorMessage(cause, "We couldn't accept the care agreement. Please try again."))
    } finally {
      setIsAccepting(false)
    }
  }

  return (
    <PageContainer narrow className="space-y-5">
      <PageHeader
        title="Care agreement"
        description={forReview ? "Read the terms of your proposed care before you accept." : `Plan reference ${arrangement.planReference}`}
      />

      {!forReview && (arrangement.acceptedAt || acceptedNow) && (
        <Notice icon={CheckCircle2}>
          {arrangement.acceptedAt
            ? `You accepted this agreement on ${formatLongDate(arrangement.acceptedAt)}.`
            : "You've accepted this agreement. Your coordinator will confirm your first visit."}
        </Notice>
      )}

      <SummaryList rows={agreementRows(arrangement)} />

      {forReview ? (
        <>
          <Notice icon={Info}>
            By accepting, you agree to the care, schedule and costs above. Your care provider confirms the final contract terms with you
            before your first visit. You can ask for a change at any time.
          </Notice>

          <CheckboxField checked={agreed} onChange={setAgreed}>
            I have read this care agreement and the{" "}
            <Link href={ROUTES.PORTAL.CANCELLATION_TERMS} className="font-semibold text-[#0062F5] hover:underline">
              cancellation terms
            </Link>
            .
          </CheckboxField>

          {acceptError && (
            <p role="alert" className="text-sm text-red-600">
              {acceptError}
            </p>
          )}

          <div className="space-y-3">
            <button type="button" onClick={accept} disabled={!agreed || isAccepting} className={actionButtonClass("primary", "justify-center")}>
              {isAccepting ? "Accepting…" : "Accept care agreement"}
            </button>
            <Link href={COORDINATOR_HREF} className={actionButtonClass("outline", "justify-center border-blue-200")}>
              Ask for a change
            </Link>
          </div>
        </>
      ) : (
        <div className="space-y-3">
          <Link href={ROUTES.PORTAL.CARE_PLAN} className={actionButtonClass("primary", "justify-center")}>
            View your care plan
          </Link>
          <Link href={COORDINATOR_HREF} className={actionButtonClass("outline", "justify-center border-blue-200")}>
            Ask for a change
          </Link>
        </div>
      )}
    </PageContainer>
  )
}
