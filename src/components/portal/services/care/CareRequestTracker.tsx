"use client"

import React from "react"
import Link from "next/link"
import { CalendarDays, FileText } from "lucide-react"
import { actionButtonClass } from "@/components/portal/appointments/shared"
import { PageContainer, PageHeader } from "@/components/portal/ui"
import { formatLongDate, formatTime } from "@/lib/appointments"
import { JOURNEY, currentStage, isOpen, stageBadge, type CareRequest } from "@/lib/care"
import { ROUTES } from "@/lib/constants"
import { cn } from "@/lib/utils"
import { ServiceRow } from "../shared"
import { COORDINATOR_HREF, CareRequestFallback, StatusChip, requestTone, useMyCareRequest } from "./shared"
import { CARD_GRID } from "@/components/portal/styles"

type StageState = "done" | "current" | "upcoming"

function Journey({ request }: { request: CareRequest }) {
  const stage = isOpen(request) ? currentStage(request) : -1
  return (
    <ol aria-label="Your care journey" className="space-y-0">
      {JOURNEY.map((item, index) => {
        const state: StageState = stage === -1 ? "upcoming" : index < stage ? "done" : index === stage ? "current" : "upcoming"
        const last = index === JOURNEY.length - 1
        return (
          <li key={item.title} className="relative flex gap-4 pb-6 last:pb-0">
            {!last && <span aria-hidden className="absolute left-[7px] top-4 bottom-0 w-0.5 bg-slate-200" />}
            <span
              aria-hidden
              className={cn(
                "relative mt-1 w-4 h-4 shrink-0 rounded-full",
                state === "done" && "bg-emerald-600",
                state === "current" && "bg-[#0062F5] ring-4 ring-blue-100",
                state === "upcoming" && "bg-slate-200"
              )}
            />
            <div className="min-w-0">
              <p className={cn("text-[15px] font-semibold", state === "upcoming" ? "text-slate-500" : "text-slate-900")}>
                {item.title}
                <span className="sr-only">{state === "done" ? ", complete" : state === "current" ? ", in progress" : ", not started"}</span>
              </p>
              <p className="text-sm text-slate-500">{item.description}</p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

export function CareRequestTracker() {
  const resource = useMyCareRequest()
  const request = resource.data
  if (!request) return <CareRequestFallback resource={resource} />

  const { arrangement, scheduledAssessmentAt } = request
  return (
    <PageContainer className="space-y-5">
      <PageHeader title="Your care request" description={`Reference ${request.reference}`} />

      <StatusChip tone={requestTone(request)}>{stageBadge(request)}</StatusChip>

      <Journey request={request} />

      <div className={`${CARD_GRID} pt-1`}>
        <ServiceRow
          size="lg"
          item={{
            title: "Assessment details",
            description: scheduledAssessmentAt
              ? `${formatLongDate(scheduledAssessmentAt)} at ${formatTime(scheduledAssessmentAt)}`
              : request.status === "completed"
                ? "Your assessment is complete"
                : "Your coordinator will arrange this with you",
            href: ROUTES.PORTAL.CARE_ASSESSMENT,
            icon: CalendarDays,
            tone: "blue",
          }}
        />
        <ServiceRow
          size="lg"
          item={{
            title: "Preview your care proposal",
            description: !arrangement
              ? "Shared with you after your assessment"
              : arrangement.status === "review_pending"
                ? "Review the proposed support and costs"
                : "Your agreed support, schedule and costs",
            href: ROUTES.PORTAL.CARE_PROPOSAL,
            icon: FileText,
            tone: "blue",
          }}
        />
      </div>

      <Link href={COORDINATOR_HREF} className={actionButtonClass("outline", "justify-center border-slate-300")}>
        Message your coordinator
      </Link>
    </PageContainer>
  )
}
