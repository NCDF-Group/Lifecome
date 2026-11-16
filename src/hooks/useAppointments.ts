"use client"

import { appointmentService, type AvailabilitySlot, type ClinicSlot, type ClinicalService, type OperatingClinic } from "@/services/appointment.service"
import type { Appointment, Doctor } from "@/types"
import { useResource } from "./useResource"

const fetchAppointment = (id: string) => appointmentService.getAppointment(id)
// Keys hold two values, joined with "|", since a resource is fetched by one string
const fetchAvailability = (key: string) => {
  const [providerId, clinicId] = key.split("|")
  return appointmentService.getAvailability(providerId, clinicId || null)
}
const fetchClinics = () => appointmentService.getClinics()
const fetchClinicAvailability = (key: string) => {
  const [clinicId, specialty] = key.split("|")
  return appointmentService.getClinicAvailability(clinicId, specialty || undefined)
}
const fetchClinicalServices = () => appointmentService.getClinicalServices()
const fetchOnlineProviders = (specialty: string) => appointmentService.getProviders({ specialty, consultationMode: "video" })

export const useAppointment = (id: string | null) =>
  useResource<Appointment>(id, fetchAppointment, "We couldn't load this appointment.")

/** A clinician's open times at a clinic, or their online times without one */
export const useAvailability = (providerId: string | null, clinicId?: string | null) =>
  useResource<AvailabilitySlot[]>(providerId && `${providerId}|${clinicId ?? ""}`, fetchAvailability, "We couldn't load available times.")

export const useClinics = () => useResource<OperatingClinic[]>("all", fetchClinics, "We couldn't load clinics.")

export const useClinicAvailability = (clinicId: string | null, specialty: string) =>
  useResource<ClinicSlot[]>(clinicId && `${clinicId}|${specialty}`, fetchClinicAvailability, "We couldn't load available times.")

export const useClinicalServices = () =>
  useResource<ClinicalService[]>("all", fetchClinicalServices, "We couldn't load appointment types.")

export const useOnlineProviders = (specialty: string) =>
  useResource<Doctor[]>(specialty, fetchOnlineProviders, "We couldn't load clinicians.")
