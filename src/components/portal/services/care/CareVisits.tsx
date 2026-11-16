"use client"

import React from "react"
import Link from "next/link"
import { CalendarDays, CalendarX, FileText } from "lucide-react"
import { actionButtonClass } from "@/components/portal/appointments/shared"
import { EmptyState, PageContainer, PageHeader } from "@/components/portal/ui"
import { formatLongDate } from "@/lib/appointments"
import { formatVisitDay, formatVisitTimes, type CareVisit } from "@/lib/care"
import { ROUTES } from "@/lib/constants"
import { ServiceRow } from "../shared"
import { COORDINATOR_HREF, CareLoadState, useCareOverview } from "./shared"
import { CARD_GRID } from "@/components/portal/styles"

const visitHref = (visit: CareVisit) => `${ROUTES.PORTAL.CARE_VISITS}/${encodeURIComponent(visit.id)}`

function describe(visit: CareVisit) {
  return [formatVisitTimes(visit), visit.careWorkerName, visit.status === "in_progress" ? "In progress" : null]
    .filter(Boolean)
    .join(" · ")
}

export function CareVisits() {
  const overview = useCareOverview()
  const visits = overview.data?.visits ?? []
  // Dates are compared when the data arrives, so the lists don't shift between renders
  const now = overview.loadedAt ?? 0

  const upcoming = visits
    .filter((visit) => visit.status === "in_progress" || (visit.status === "scheduled" && new Date(visit.startsAt).getTime() >= now))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
  const lastNote = visits
    .filter((visit) => visit.status === "completed" && visit.notes)
    .sort((a, b) => b.startsAt.localeCompare(a.startsAt))[0]

  return (
    <PageContainer className="space-y-5">
      <PageHeader title="Your care visits" description="A clear view of who is coming and when." />
      <CareLoadState resource={overview} label="Loading your care visits" />

      {overview.data && (
        <>
          {upcoming.length === 0 ? (
            <EmptyState
              icon={CalendarX}
              title="No visits booked"
              description="Your care team will book visits once your care plan is agreed."
            />
          ) : (
            <section aria-labelledby="upcoming-visits">
              <h2 id="upcoming-visits" className="sr-only">
                Upcoming visits
              </h2>
              <ul className={CARD_GRID}>
                {upcoming.map((visit) => (
                  <li key={visit.id}>
                    <ServiceRow
                      size="lg"
                      item={{ title: formatVisitDay(visit.startsAt), description: describe(visit), href: visitHref(visit), icon: CalendarDays, tone: "blue" }}
                    />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {lastNote && (
            <ServiceRow
              size="lg"
              item={{
                title: "Previous visit note",
                description: `Completed · ${formatLongDate(lastNote.startsAt)}`,
                href: visitHref(lastNote),
                icon: FileText,
                tone: "blue",
              }}
            />
          )}

          <Link href={COORDINATOR_HREF} className={actionButtonClass("outline", "justify-center border-blue-200")}>
            Request a schedule change
          </Link>
        </>
      )}
    </PageContainer>
  )
}
