"use client"

import React from "react"
import Link from "next/link"
import { CalendarClock, Check } from "lucide-react"
import { SummaryList, actionButtonClass } from "@/components/portal/appointments/shared"
import { EmptyState, PageContainer, PageHeader } from "@/components/portal/ui"
import { formatLongDate, formatTime } from "@/lib/appointments"
import { FORMAT_LABELS } from "@/lib/care"
import { ROUTES } from "@/lib/constants"
import { CareRequestFallback, coordinatorHref, useMyCareRequest } from "./shared"

const TO_CONFIRM = "To be confirmed"

const PREPARE = ["Think about everyday routines", "Include the people you want involved", "Bring questions about care and costs"]

export function CareAssessment() {
  const resource = useMyCareRequest()
  const request = resource.data
  if (!request) return <CareRequestFallback resource={resource} />

  const { assessment } = request
  return (
    <PageContainer className="space-y-5">
      <PageHeader title="Your care assessment" description="A conversation about your needs and preferences." />

      {assessment ? (
        <>
          <SummaryList
            rows={[
              { label: "Coordinator", value: assessment.coordinatorName ?? TO_CONFIRM },
              { label: "Date", value: assessment.startsAt ? formatLongDate(assessment.startsAt) : TO_CONFIRM },
              { label: "Time", value: assessment.startsAt ? `${formatTime(assessment.startsAt)} · UK time` : TO_CONFIRM },
              { label: "Format", value: assessment.format ? FORMAT_LABELS[assessment.format] : TO_CONFIRM },
              { label: "Contact", value: assessment.contactNumber ?? TO_CONFIRM },
            ]}
          />
          <section aria-labelledby="assessment-prepare">
            <h2 id="assessment-prepare" className="sr-only">
              How to prepare
            </h2>
            <ul className="space-y-2.5">
              {PREPARE.map((tip) => (
                <li key={tip} className="flex items-center gap-2.5 text-sm sm:text-[15px] text-slate-600">
                  <Check className="w-4 h-4 shrink-0 text-emerald-600" aria-hidden />
                  {tip}
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : (
        <EmptyState
          icon={CalendarClock}
          title="Your assessment hasn't been arranged yet"
          description="Your coordinator will contact you to agree a time that suits you."
        />
      )}

      <div className="space-y-3">
        <Link href={coordinatorHref(request)} className={actionButtonClass("primary", "justify-center")}>
          {assessment ? "Discuss or change assessment" : "Message your coordinator"}
        </Link>
        {request.proposal && (
          <Link href={ROUTES.PORTAL.CARE_PROPOSAL} className={actionButtonClass("outline", "justify-center border-blue-200")}>
            View care proposal
          </Link>
        )}
      </div>
    </PageContainer>
  )
}
