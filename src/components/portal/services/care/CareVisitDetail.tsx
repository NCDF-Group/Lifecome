"use client"

import React, { useState } from "react"
import Link from "next/link"
import { CalendarX, CircleCheckBig, FileText, Info, MessageSquareText } from "lucide-react"
import { SummaryList, actionButtonClass, ActionButtonContent } from "@/components/portal/appointments/shared"
import { EmptyState, ErrorState, PageColumns, PageContainer, PageHeader, SidePanel, StatusChip, type ChipTone } from "@/components/portal/ui"
import { getApiErrorMessage } from "@/lib/api-client"
import { formatLongDate } from "@/lib/appointments"
import { formatVisitTimes, type CareVisit, type CareVisitStatus } from "@/lib/care"
import { ROUTES } from "@/lib/constants"
import { careService } from "@/services/care.service"
import { ServiceRow } from "../shared"
import { COORDINATOR_HREF, CareLoadState, useCareOverview } from "./shared"

const STATUS: Record<CareVisitStatus, { label: string; tone: ChipTone }> = {
  scheduled: { label: "Booked", tone: "blue" },
  in_progress: { label: "In progress", tone: "green" },
  completed: { label: "Completed", tone: "grey" },
  cancelled: { label: "Cancelled", tone: "grey" },
  missed: { label: "Missed", tone: "amber" },
}

/** The backend's limits on a cancellation reason (CancelCareVisitDto) */
const REASON_MIN = 3
const REASON_MAX = 1000

const TEXTAREA =
  "w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#0062F5] focus:ring-2 focus:ring-blue-100"

function CancelVisitForm({ visit, onCancelled }: { visit: CareVisit; onCancelled: () => void }) {
  const [reason, setReason] = useState("")
  const [isConfirmed, setIsConfirmed] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const trimmed = reason.trim()

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!isConfirmed || trimmed.length < REASON_MIN) return
    setError(null)
    setIsSubmitting(true)
    try {
      await careService.cancelVisit(visit.id, trimmed)
      onCancelled()
    } catch (cause) {
      setError(getApiErrorMessage(cause, "We couldn't cancel this visit. Please try again."))
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="cancel-reason" className="block text-sm font-semibold text-slate-900 mb-1.5">
          Why are you cancelling?
        </label>
        <textarea
          id="cancel-reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          rows={3}
          minLength={REASON_MIN}
          maxLength={REASON_MAX}
          required
          className={TEXTAREA}
        />
        <p className="mt-1 text-xs text-slate-500">Your care team will see this.</p>
      </div>

      <label className="flex items-center gap-3 rounded-2xl border border-[#DCE8FB] bg-[#F0F6FF] px-4 py-3 cursor-pointer">
        <input
          type="checkbox"
          checked={isConfirmed}
          onChange={(event) => setIsConfirmed(event.target.checked)}
          className="w-5 h-5 rounded accent-[#0062F5] cursor-pointer"
        />
        <span className="text-sm font-semibold text-slate-900">I want to cancel this visit.</span>
      </label>

      <p className="text-xs text-slate-500">
        Cancellations follow our{" "}
        <Link href={ROUTES.PORTAL.CANCELLATION_TERMS} className="font-semibold text-[#0062F5] hover:underline">
          cancellation terms
        </Link>
        .
      </p>

      {error && <ErrorState message={error} />}

      <button type="submit" disabled={!isConfirmed || trimmed.length < REASON_MIN || isSubmitting} className={actionButtonClass("danger")}>
        <ActionButtonContent align="inline">{isSubmitting ? "Cancelling…" : "Cancel visit"}</ActionButtonContent>
      </button>
    </form>
  )
}

export function CareVisitDetail({ id }: { id: string }) {
  const overview = useCareOverview()
  const [isCancelling, setIsCancelling] = useState(false)
  const [justCancelled, setJustCancelled] = useState(false)
  const visit = overview.data?.visits.find((item) => item.id === id) ?? null
  const now = overview.loadedAt ?? 0

  if (!overview.data) {
    return (
      <PageContainer className="space-y-4">
        <PageHeader title="Care visit" />
        <CareLoadState resource={overview} label="Loading your care visit" />
      </PageContainer>
    )
  }

  if (!visit) {
    return (
      <PageContainer narrow>
        <PageHeader title="Care visit" />
        <EmptyState
          icon={CalendarX}
          title="We couldn't find this visit"
          description="It may have been removed by your care team."
          action={
            <Link href={ROUTES.PORTAL.CARE_VISITS} className="text-sm font-semibold text-[#0062F5] hover:underline">
              View your care visits
            </Link>
          }
        />
      </PageContainer>
    )
  }

  const status = STATUS[visit.status]
  const canCancel = visit.status === "scheduled" && new Date(visit.startsAt).getTime() > now

  return (
    <PageContainer className="space-y-4 sm:space-y-4">
      <PageHeader title="Your care visit" description={formatLongDate(visit.startsAt)} />

      {justCancelled && (
        <div role="status" className="flex items-start gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-800">
          <CircleCheckBig className="w-5 h-5 shrink-0 text-emerald-600" aria-hidden />
          <span>This visit has been cancelled. Your care team can see the reason you gave.</span>
        </div>
      )}

      <PageColumns
        aside={
          <SidePanel title={canCancel ? "Manage this visit" : undefined}>
            {canCancel ? (
              isCancelling ? (
                <CancelVisitForm
                  visit={visit}
                  onCancelled={() => {
                    setIsCancelling(false)
                    setJustCancelled(true)
                    overview.reload()
                  }}
                />
              ) : (
                <div className="space-y-3">
                  <Link href={COORDINATOR_HREF} className={actionButtonClass("primary", "justify-center")}>
                    Ask to change this visit
                  </Link>
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => setIsCancelling(true)}
                      className="inline-block rounded-lg px-3 py-2 text-sm sm:text-[15px] font-medium text-[#0062F5] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0062F5]"
                    >
                      Cancel this visit
                    </button>
                  </div>
                </div>
              )
            ) : (
              <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                <Info className="w-5 h-5 shrink-0 text-slate-400" aria-hidden />
                <span>
                  {visit.status === "in_progress"
                    ? "This visit is happening now. Message your care team if you need anything."
                    : "This visit can no longer be changed."}
                </span>
              </div>
            )}
          </SidePanel>
        }
        after={
          <ServiceRow
            size="home"
            item={{
              title: "Message your care team",
              description: "Questions about this visit",
              href: COORDINATOR_HREF,
              icon: MessageSquareText,
              tone: "blue",
            }}
          />
        }
      >
        <section aria-label="Visit details" className="space-y-2">
          <StatusChip tone={status.tone}>{status.label}</StatusChip>
          <SummaryList
            rows={[
              { label: "Date", value: formatLongDate(visit.startsAt) },
              { label: "Time", value: `${formatVisitTimes(visit)} · UK time` },
              { label: "Care worker", value: visit.careWorkerName ?? "To be confirmed" },
              ...(visit.serviceType ? [{ label: "Support", value: visit.serviceType }] : []),
            ]}
          />
        </section>

        {visit.notes && (
          <section aria-labelledby="visit-note" className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
            <h2 id="visit-note" className="flex items-center gap-2 text-[15px] font-semibold text-slate-900">
              <FileText className="w-4 h-4 text-[#0062F5]" aria-hidden />
              Visit note
            </h2>
            <p className="mt-2 whitespace-pre-line text-sm text-slate-600">{visit.notes}</p>
          </section>
        )}
      </PageColumns>
    </PageContainer>
  )
}
