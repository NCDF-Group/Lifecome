"use client"

import { WELLBEING_SERVICES, WELLBEING_SPECIALTY, type WellbeingServiceId } from "@/lib/wellbeing"
import { formatFee } from "@/lib/appointments"
import { wellbeingService, type WellbeingPlanSummary } from "@/services/wellbeing.service"
import { useAppointment, useClinicalServices, useOnlineProviders } from "./useAppointments"
import { useResource } from "./useResource"

const fetchPlan = () => wellbeingService.getPlan()

/** A wellbeing session is an appointment, read from the API like any other. */
export function useWellbeingSession(id: string) {
  const { data, error, reload } = useAppointment(id)
  return { session: data, error, reload }
}

/** The bookable service behind a wellbeing page, with its fee from the API's catalogue. */
export function useWellbeingService(serviceId: WellbeingServiceId) {
  const services = useClinicalServices()
  const service = services.data?.find((option) => option.code === WELLBEING_SERVICES[serviceId].code && option.isActive)
  const fee = service ? formatFee({ feeMinor: service.basePriceKobo, currency: "GBP" }) : null
  return {
    service,
    fee,
    /** True once the catalogue has loaded without this service in it */
    isUnavailable: services.data !== null && !service,
    isLoading: services.isLoading,
    error: services.error,
    reload: services.reload,
  }
}

/** Shown where the fee goes while it loads, or when it can't be found */
export const feeLabel = ({ fee, isLoading }: { fee: string | null; isLoading: boolean }) => fee ?? (isLoading ? "…" : "Not available")

export const useWellbeingPractitioners = () => useOnlineProviders(WELLBEING_SPECIALTY)

export const useWellbeingPlan = () => useResource<WellbeingPlanSummary>("me", fetchPlan, "We couldn't load your wellbeing plan.")
