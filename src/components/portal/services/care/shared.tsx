"use client"

import React from "react"
import Link from "next/link"
import { ClipboardList } from "lucide-react"
import { EmptyState, ErrorState, LoadingCards, PageContainer } from "@/components/portal/ui"
import { useResource, type Resource } from "@/hooks/useResource"
import { isCurrentPlan, isOpen, type CareArrangement, type CareRequest, type CareVisit } from "@/lib/care"
import { ROUTES } from "@/lib/constants"
import { cn } from "@/lib/utils"
import { careService } from "@/services/care.service"

const fetchMine = () => careService.getMine()

/** The patient's current care request: the newest one still open, otherwise the newest. */
export function useMyCareRequest(): Resource<CareRequest | null> {
  const requests = useResource("mine", fetchMine, "We couldn't load your care request.")
  const newestFirst = [...(requests.data ?? [])].sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
  const current = newestFirst.find(isOpen) ?? newestFirst[0] ?? null
  return { ...requests, data: requests.data ? current : null }
}

/** Starts a message to the Care coordination team */
export const COORDINATOR_HREF = `${ROUTES.PORTAL.NEW_MESSAGE}?team=care&topic=care_support`

export type ChipTone = "blue" | "amber" | "green" | "grey"

const CHIP_TONES: Record<ChipTone, string> = {
  blue: "bg-blue-100 text-[#0062F5]",
  amber: "bg-amber-100 text-amber-800",
  green: "bg-emerald-100 text-emerald-800",
  grey: "bg-slate-100 text-slate-600",
}

export function StatusChip({ tone, children }: { tone: ChipTone; children: React.ReactNode }) {
  return <span className={cn("inline-flex rounded-md px-2 py-1 text-xs font-semibold", CHIP_TONES[tone])}>{children}</span>
}

export function requestTone(request: CareRequest): ChipTone {
  const arrangement = request.status === "completed" ? request.arrangement?.status : null
  if (!isOpen(request) || arrangement === "completed" || arrangement === "paused") return "grey"
  if (arrangement === "review_pending") return "amber"
  if (arrangement === "active") return "green"
  return "blue"
}

/** Loading, error and "no request yet" states shared by the care request pages. */
export function CareRequestFallback({ resource }: { resource: Resource<CareRequest | null> }) {
  return (
    <PageContainer className="space-y-4">
      {resource.isLoading && <LoadingCards count={3} label="Loading your care request" />}
      {resource.error && <ErrorState message={resource.error} onRetry={resource.reload} />}
      {!resource.isLoading && !resource.error && (
        <EmptyState
          icon={ClipboardList}
          title="No care request yet"
          description="Tell us about the support you need and a coordinator will be in touch."
          action={
            <Link
              href={ROUTES.PORTAL.CARE_REQUEST}
              className="inline-flex items-center justify-center rounded-xl bg-[#0062F5] hover:bg-[#0052cc] px-5 py-3 text-[15px] font-semibold text-white"
            >
              Request care
            </Link>
          }
        />
      )}
    </PageContainer>
  )
}

export interface CareOverview {
  /** The request behind the current care plan, otherwise the newest open request */
  request: CareRequest | null
  /** The active or paused arrangement, once a proposal has been accepted */
  plan: CareArrangement | null
  visits: CareVisit[]
}

const fetchOverview = async (): Promise<CareOverview> => {
  const [requests, visits] = await Promise.all([careService.getMine(), careService.getVisits()])
  const planRequest = requests.find((request) => isCurrentPlan(request.arrangement)) ?? null
  return {
    request: planRequest ?? requests.find(isOpen) ?? null,
    plan: planRequest?.arrangement ?? null,
    visits,
  }
}

/** Everything the care plan, visits and team pages show */
export const useCareOverview = () => useResource("overview", fetchOverview, "We couldn't load your care details.")

/** Loading and error states for the care plan, visits and team pages */
export function CareLoadState({ resource, label }: { resource: Resource<unknown>; label: string }) {
  return (
    <>
      {resource.isLoading && <LoadingCards count={3} label={label} />}
      {resource.error && <ErrorState message={resource.error} onRetry={resource.reload} />}
    </>
  )
}
