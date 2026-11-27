import { apiClient } from "@/lib/api-client"
import type { Appointment, Doctor } from "@/types"

export interface AvailabilitySlot {
  id: string
  providerId: string
  startsAt: string
  durationMinutes: number
  isBooked: boolean
  heldUntil: string | null
  /** Set for an in-clinic time */
  clinicId?: string | null
}

/** An open in-person time at a clinic, with the clinician it's with */
export interface ClinicSlot extends AvailabilitySlot {
  providerName: string
  providerSpecialty: string
}

export interface OperatingClinic {
  id: string
  name: string
  city: string
  address: string
  postcode: string
  phone: string | null
  accessibilityDetails: string | null
  directions: string | null
  arrivalInstructions: string | null
  openingHours: string | null
  isActive: boolean
}

export interface ClinicalService {
  id: string
  code: string
  name: string
  description: string | null
  defaultDurationMinutes: number
  /** In pence, despite the name, which is left over from pricing in naira */
  basePriceKobo: number
  isActive: boolean
}

export type ConsultationStatus =
  | "booked"
  | "check_in_open"
  | "device_check"
  | "waiting"
  | "clinician_joining"
  | "connected"
  | "reconnecting"
  | "audio_fallback"
  | "ended"

export interface ConsultationSession {
  id: string
  appointmentId: string
  status: ConsultationStatus
  roomName: string | null
  startedAt: string | null
  endedAt: string | null
}

export interface ConsultationJoinCredentials {
  roomUrl: string
  token: string
  expiresAt: string
}

export interface CreateAppointmentInput {
  providerId: string
  clinicalServiceId: string
  availabilitySlotId: string
  consultationMode: "video" | "audio" | "in_person"
  /** In-clinic visits: the clinic chosen. The API fills in its name and address. */
  clinicId?: string
  presentingConcern?: string
  fundingRoute?: "pay_per_visit" | "lifecome_benefits" | "workplace" | "membership"
  serviceCategory?: "gp" | "menopause" | "care" | "wellbeing"
  locationCity?: string
  clinicName?: string
  clinicAddress?: string
  arrivalInstructions?: string
  intake?: {
    reason?: string
    medicinesAndAllergies?: string
    accessibilitySupport?: string
    callbackNumber?: string
    patientLocation?: string
    understoodRemoteLimits?: boolean
  }
}

export const appointmentService = {
  async getAppointments(): Promise<Appointment[]> {
    const { data } = await apiClient.get<Appointment[]>("/appointments")
    return data
  },

  async getAppointment(id: string): Promise<Appointment> {
    const { data } = await apiClient.get<Appointment>(`/appointments/${encodeURIComponent(id)}`)
    return data
  },

  async getProviders(filters: {
    search?: string
    specialty?: string
    city?: string
    consultationMode?: "video" | "audio" | "in_person"
  } = {}): Promise<Doctor[]> {
    const { data } = await apiClient.get<Doctor[]>("/providers", { params: filters })
    return data
  },

  async getProviderSpecialties(): Promise<string[]> {
    const { data } = await apiClient.get<string[]>("/providers/specialties")
    return data
  },

  async getClinicalServices(): Promise<ClinicalService[]> {
    const { data } = await apiClient.get<ClinicalService[]>("/clinical-services")
    return data
  },

  /** The branches taking in-person bookings */
  async getClinics(): Promise<OperatingClinic[]> {
    const { data } = await apiClient.get<OperatingClinic[]>("/gp/clinics")
    return data
  },

  async getClinic(id: string): Promise<OperatingClinic> {
    const { data } = await apiClient.get<OperatingClinic>(`/gp/clinics/${encodeURIComponent(id)}`)
    return data
  },

  /** A clinician's open times at `clinicId`, or their online times when it's left out */
  async getAvailability(providerId: string, clinicId?: string | null): Promise<AvailabilitySlot[]> {
    const { data } = await apiClient.get<AvailabilitySlot[]>(
      `/scheduling/providers/${encodeURIComponent(providerId)}/availability`,
      { params: clinicId ? { clinicId } : undefined }
    )
    return data
  },

  /** Open in-person times at a clinic, soonest first, optionally for one specialty */
  async getClinicAvailability(clinicId: string, specialty?: string): Promise<ClinicSlot[]> {
    const { data } = await apiClient.get<ClinicSlot[]>(`/gp/clinics/${encodeURIComponent(clinicId)}/availability`, {
      params: specialty ? { specialty } : undefined,
    })
    return data
  },

  async holdSlot(slotId: string): Promise<AvailabilitySlot> {
    const { data } = await apiClient.post<AvailabilitySlot>("/scheduling/slots/hold", { slotId })
    return data
  },

  async bookAppointment(input: CreateAppointmentInput): Promise<Appointment> {
    const { data } = await apiClient.post<Appointment>("/appointments", input, {
      headers: { "Idempotency-Key": crypto.randomUUID() },
    })
    return data
  },

  async cancelAppointment(id: string, reason?: string): Promise<Appointment> {
    const { data } = await apiClient.post<Appointment>(
      `/appointments/${encodeURIComponent(id)}/cancel`,
      reason ? { reason } : undefined
    )
    return data
  },

  async rescheduleAppointment(id: string, newAvailabilitySlotId: string): Promise<Appointment> {
    const { data } = await apiClient.post<Appointment>(
      `/appointments/${encodeURIComponent(id)}/reschedule`,
      { newAvailabilitySlotId },
      { headers: { "Idempotency-Key": crypto.randomUUID() } }
    )
    return data
  },

  async getConsultation(appointmentId: string): Promise<ConsultationSession> {
    const { data } = await apiClient.get<ConsultationSession>(`/appointments/${encodeURIComponent(appointmentId)}/consultation`)
    return data
  },

  async transitionConsultation(appointmentId: string, status: ConsultationStatus): Promise<ConsultationSession> {
    const { data } = await apiClient.post<ConsultationSession>(`/appointments/${encodeURIComponent(appointmentId)}/consultation/transition`, { status })
    return data
  },

  /** A short-lived pass into the private video room, issued only once the clinician has started the call */
  async joinConsultation(appointmentId: string): Promise<ConsultationJoinCredentials> {
    const { data } = await apiClient.post<ConsultationJoinCredentials>(`/appointments/${encodeURIComponent(appointmentId)}/consultation/join`)
    return data
  },

  /**
   * Stripe's payment page for a held booking (Lifecome-Backend src/modules/payment). Stripe returns the
   * patient to `successPath` with the session id, or to `cancelPath`. `confirmed` means nothing was due.
   */
  async startPayment(id: string, paths: { successPath: string; cancelPath: string }): Promise<{ checkoutUrl: string | null; confirmed: boolean }> {
    const { data } = await apiClient.post<{ checkoutUrl?: string; confirmed?: boolean }>(`/appointments/${encodeURIComponent(id)}/payment/checkout`, paths)
    if (!data?.confirmed && !data?.checkoutUrl) throw new Error("We couldn't open the payment page. Please try again.")
    return { checkoutUrl: data.checkoutUrl ?? null, confirmed: Boolean(data.confirmed) }
  },

  /** The patient came back from Stripe without paying: drops the held booking and frees its time */
  async abandonPayment(id: string): Promise<void> {
    await apiClient.post(`/appointments/${encodeURIComponent(id)}/payment/abandon`)
  },

  /** Checks the payment with Stripe when the patient comes back; a paid booking is confirmed */
  async confirmPayment(id: string, sessionId: string): Promise<Appointment> {
    const { data } = await apiClient.post<Appointment>(`/appointments/${encodeURIComponent(id)}/payment/confirm`, { sessionId })
    return data
  },
}
