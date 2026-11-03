"use client"

import React from "react"
import Link from "next/link"
import { ClipboardList } from "lucide-react"
import { EmptyState, ErrorState, LoadingCards, PageContainer } from "@/components/portal/ui"
import { useResource, type Resource } from "@/hooks/useResource"
import { isOpen, type CareRequest } from "@/lib/care"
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

/** Opens the conversation with the coordinator, or starts one with the Care coordination team. */
export const coordinatorHref = (request: CareRequest | null) =>
  request?.messageThreadId
    ? `${ROUTES.PORTAL.MESSAGES}/${encodeURIComponent(request.messageThreadId)}`
    : `${ROUTES.PORTAL.NEW_MESSAGE}?team=care&topic=care_support`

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
  if (!isOpen(request)) return "grey"
  if (request.status === "proposal_ready") return "amber"
  if (request.status === "agreed" || request.status === "active") return "green"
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
