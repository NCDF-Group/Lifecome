"use client"

import React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Check } from "lucide-react"
import { SummaryList } from "@/components/portal/appointments/shared"
import { PRIMARY_BUTTON } from "@/components/portal/styles"
import { ErrorState, PageContainer } from "@/components/portal/ui"
import { useResource } from "@/hooks/useResource"
import { STATUS_LABELS, type CareRequest } from "@/lib/care"
import { ROUTES } from "@/lib/constants"
import { cn } from "@/lib/utils"
import { careService } from "@/services/care.service"

const fetchRequest = (id: string) => careService.getRequest(id)

export function CareRequestSent() {
  const id = useSearchParams().get("id")
  const request = useResource<CareRequest | null>(id, fetchRequest, "We couldn't load your request details.")

  return (
    <PageContainer narrow className="space-y-6 pt-4 sm:pt-6">
      <span aria-hidden className="mx-auto w-[88px] h-[88px] rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center">
        <Check className="w-10 h-10" strokeWidth={2.25} />
      </span>

      <div role="status">
        <h1 className="text-[28px] sm:text-[32px] font-bold text-slate-900 tracking-tight leading-tight">Your care request is in</h1>
        <p className="mt-2 text-sm sm:text-[15px] text-slate-500 leading-relaxed">
          Your coordinator will discuss your needs, availability and next steps. No care visits or charges have been
          confirmed.
        </p>
      </div>

      {/* The request was accepted even if its details can't be shown, so the confirmation stays */}
      {request.isLoading && (
        <div role="status" className="space-y-3 animate-pulse">
          <span className="sr-only">Loading your request details</span>
          <div className="h-5 rounded bg-slate-100" />
          <div className="h-5 rounded bg-slate-100" />
        </div>
      )}
      {request.error && <ErrorState message={request.error} onRetry={request.reload} />}
      {request.data && (
        <SummaryList
          rows={[
            { label: "Reference", value: request.data.reference },
            { label: "Status", value: STATUS_LABELS[request.data.status] },
          ]}
        />
      )}

      <Link href={ROUTES.PORTAL.MY_CARE_REQUEST} className={cn(PRIMARY_BUTTON, "flex items-center justify-center px-4")}>
        Track your request
      </Link>
    </PageContainer>
  )
}
