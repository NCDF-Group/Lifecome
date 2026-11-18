"use client"

import React from "react"
import { Check, ChevronRight, Hospital, MapPinOff } from "lucide-react"
import { EmptyState, ErrorState, FOCUS_RING, LoadingCards } from "@/components/portal/ui"
import { useClinics } from "@/hooks/useAppointments"
import { cn } from "@/lib/utils"
import type { OperatingClinic } from "@/services/appointment.service"

export const formatClinicAddress = (clinic: Pick<OperatingClinic, "address" | "postcode">) => `${clinic.address}, ${clinic.postcode}`

export const clinicMapsHref = (clinic: Pick<OperatingClinic, "name" | "address" | "postcode">) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${clinic.name}, ${formatClinicAddress(clinic)}`)}`

const ROW_BUTTON = cn("group w-full flex items-center gap-3 sm:gap-4 rounded-2xl border bg-white p-3.5 sm:p-4 text-left cursor-pointer transition-colors", FOCUS_RING)

/** The LifeCome branches taking bookings, for the patient to choose where to be seen in person. */
export function BranchList({
  onSelect,
  selectedId,
  emptyDescription,
  emptyAction,
}: {
  onSelect: (clinic: OperatingClinic) => void
  /** Marks the branch already chosen, where the choice stays on the same page */
  selectedId?: string | null
  emptyDescription: string
  emptyAction?: React.ReactNode
}) {
  const clinics = useClinics()

  if (clinics.isLoading) return <LoadingCards label="Loading branches" />
  if (clinics.error) return <ErrorState message={clinics.error} onRetry={clinics.reload} />
  if (!clinics.data || clinics.data.length === 0) {
    return <EmptyState icon={MapPinOff} title="No branches taking bookings yet" description={emptyDescription} action={emptyAction} />
  }

  return (
    <ul className="space-y-3" aria-label="LifeCome branches">
      {clinics.data.map((clinic) => {
        const selected = clinic.id === selectedId
        return (
          <li key={clinic.id}>
            <button
              type="button"
              onClick={() => onSelect(clinic)}
              aria-pressed={selectedId === undefined ? undefined : selected}
              className={cn(ROW_BUTTON, selected ? "border-[#0062F5] bg-blue-50" : "border-slate-200 hover:border-blue-200")}
            >
              <span className="w-12 h-12 sm:w-[60px] sm:h-[60px] shrink-0 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Hospital className="w-6 h-6 sm:w-7 sm:h-7" aria-hidden />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-base sm:text-[17px] font-semibold text-[#0062F5] leading-snug">{clinic.name}</span>
                <span className="block text-sm sm:text-[15px] text-slate-500 leading-snug mt-1">{formatClinicAddress(clinic)}</span>
                {clinic.openingHours && <span className="block text-sm text-slate-500 leading-snug mt-0.5">{clinic.openingHours}</span>}
              </span>
              {selected ? (
                <Check className="w-6 h-6 shrink-0 text-[#0062F5]" aria-hidden />
              ) : (
                <ChevronRight className="w-6 h-6 shrink-0 text-[#0062F5] transition-transform group-hover:translate-x-0.5" aria-hidden />
              )}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
