"use client"

import React from "react"
import Link from "next/link"
import { CalendarClock, Check } from "lucide-react"
import { SummaryList, actionButtonClass } from "@/components/portal/appointments/shared"
import { EmptyState, PageContainer, PageHeader } from "@/components/portal/ui"
import { formatLongDate, formatTime } from "@/lib/appointments"
import { FORMAT_LABELS } from "@/lib/care"
import { ROUTES } from "@/lib/constants"
import { COORDINATOR_HREF, CareRequestFallback, useMyCareRequest } from "./shared"

const TO_CONFIRM = "To be confirmed"

const PREPARE = ["Think about everyday routines", "Include the people you want involved", "Bring questions about care and costs"]

export function CareAssessment() {
  const resource = useMyCareRequest()
  const request = resource.data
  if (!request) return <CareRequestFallback resource={resource} />

  const startsAt = request.scheduledAssessmentAt
  const isDone = request.status === "completed"

  return (
    <PageContainer narrow className="space-y-5">
      <PageHeader title="Your care assessment" description="A conversation about your needs and preferences." />

      {startsAt ? (
        <>
          <SummaryList
            rows={[
              { label: "Coordinator", value: request.coordinatorName ?? TO_CONFIRM },
              { label: "Date", value: formatLongDate(startsAt) },
              { label: "Time", value: `${formatTime(startsAt)} · UK time` },
              { label: "Format", value: request.assessmentFormat ? FORMAT_LABELS[request.assessmentFormat] : TO_CONFIRM },
              { label: "Contact", value: request.contactNumber ?? request.contactRoute ?? TO_CONFIRM },
            ]}
          />
          {!isDone && (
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
          )}
        </>
      ) : (
        <EmptyState
          icon={CalendarClock}
          title={isDone ? "Your assessment is complete" : "Your assessment hasn't been arranged yet"}
          description={
            isDone
              ? "Your coordinator will share your care proposal with you."
              : (request.nextAction ?? "Your coordinator will contact you to agree a time that suits you.")
          }
        />
      )}

      <div className="space-y-3">
        <Link href={COORDINATOR_HREF} className={actionButtonClass("primary", "justify-center")}>
          {startsAt && !isDone ? "Discuss or change assessment" : "Message your coordinator"}
        </Link>
        <Link href={ROUTES.PORTAL.CARE_PROPOSAL} className={actionButtonClass("outline", "justify-center border-blue-200")}>
          Preview care proposal
        </Link>
      </div>
    </PageContainer>
  )
}
