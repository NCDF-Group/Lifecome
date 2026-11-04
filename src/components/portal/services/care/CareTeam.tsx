"use client"

import React from "react"
import Link from "next/link"
import { actionButtonClass } from "@/components/portal/appointments/shared"
import { PageContainer, PageHeader } from "@/components/portal/ui"
import { initials, type CareVisit } from "@/lib/care"
import { COORDINATOR_HREF, CareLoadState, useCareOverview } from "./shared"

function Person({ name, role }: { name: string; role: string }) {
  return (
    <li className="flex items-center gap-3.5">
      <span aria-hidden className="w-14 h-14 shrink-0 rounded-full bg-blue-50 text-[#0062F5] text-lg font-bold flex items-center justify-center">
        {initials(name)}
      </span>
      <div className="min-w-0">
        <p className="text-[15px] font-bold text-slate-900">{name}</p>
        <p className="text-sm text-slate-500">{role}</p>
      </div>
    </li>
  )
}

function RoleCard({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
      <h2 id={id} className="text-lg font-bold text-slate-900">
        {title}
      </h2>
      <p className="mt-1.5 text-sm sm:text-[15px] text-slate-500 leading-relaxed">{children}</p>
    </section>
  )
}

/** The carers on the patient's visits, the next one first, then the most recent */
function careProfessionals(visits: CareVisit[], now: number) {
  const active = visits.filter((visit) => visit.careWorkerName && visit.status !== "cancelled")
  const upcoming = active.filter((visit) => new Date(visit.startsAt).getTime() >= now).sort((a, b) => a.startsAt.localeCompare(b.startsAt))
  const past = active.filter((visit) => new Date(visit.startsAt).getTime() < now).sort((a, b) => b.startsAt.localeCompare(a.startsAt))
  return [...new Set([...upcoming, ...past].map((visit) => visit.careWorkerName!.trim()))]
}

export function CareTeam() {
  const overview = useCareOverview()
  const coordinator = overview.data?.request?.coordinatorName ?? null
  const carers = overview.data ? careProfessionals(overview.data.visits, overview.loadedAt ?? 0) : []

  return (
    <PageContainer className="space-y-5">
      <PageHeader title="People you can turn to" description="The people supporting your care." />
      <CareLoadState resource={overview} label="Loading your care team" />

      {overview.data && (
        <>
          {coordinator && (
            <ul>
              <Person name={coordinator} role="Care coordinator" />
            </ul>
          )}
          <RoleCard id="team-coordinator" title="Your care coordinator">
            {coordinator
              ? "Helps arrange assessments, agree the care plan and review changes."
              : "A coordinator will be named when your care assessment is arranged. They help arrange assessments, agree the care plan and review changes."}
          </RoleCard>

          {carers.length > 0 && (
            <ul className="space-y-3">
              {carers.map((name) => (
                <Person key={name} name={name} role="Care professional" />
              ))}
            </ul>
          )}
          <RoleCard id="team-carers" title={carers.length > 1 ? "Your care professionals" : "Your care professional"}>
            {carers.length > 0
              ? "Supports agreed routines and records visit notes for your care team."
              : "Your care professional will be named when your visits are booked. They support agreed routines and record visit notes."}
          </RoleCard>

          <Link href={COORDINATOR_HREF} className={actionButtonClass("primary", "justify-center")}>
            Message your care team
          </Link>
        </>
      )}
    </PageContainer>
  )
}
