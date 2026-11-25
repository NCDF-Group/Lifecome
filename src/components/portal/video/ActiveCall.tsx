"use client"

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Maximize2, Mic, MicOff, PhoneOff, Video, VideoOff, X } from "lucide-react"
import { FOCUS_RING } from "@/components/portal/ui"
import { useDailyCall, type CallPhase, type RemoteParticipant } from "@/hooks/useDailyCall"
import { useLocalMedia } from "@/hooks/useLocalMedia"
import { getInitials } from "@/lib/appointments"
import { ROUTES } from "@/lib/constants"
import { cn } from "@/lib/utils"
import { wellbeingSessionPath } from "@/lib/wellbeing"
import { appointmentService, type ConsultationStatus } from "@/services/appointment.service"
import type { Appointment } from "@/types"

const STATUS_POLL_MS = 5000
export const IN_CALL_STATUSES: ConsultationStatus[] = ["connected", "reconnecting", "audio_fallback"]
// Once the clinician has started the call, the patient can be let into the video room
const JOINABLE_STATUSES: ConsultationStatus[] = ["clinician_joining", ...IN_CALL_STATUSES]

export const consultationPath = (id: string) => `${ROUTES.PORTAL.APPOINTMENTS}/${encodeURIComponent(id)}/consultation`

/** The page that shows this appointment's call: a wellbeing session has its own */
export const callPagePath = (appointment: Appointment) =>
  appointment.serviceCategory === "wellbeing" ? wellbeingSessionPath(appointment.id, "join") : consultationPath(appointment.id)

/** Who the patient is waiting for, when the appointment doesn't name them */
export const clinicianName = (appointment: Appointment) =>
  appointment.providerName || (appointment.serviceCategory === "wellbeing" ? "Your practitioner" : "Your GP")

// The steps a patient moves through themselves, in order, before their clinician joins
const CHECK_IN_STEPS: ConsultationStatus[] = ["check_in_open", "device_check", "waiting"]

/** Tells the care team the patient is waiting. Steps already taken are skipped, so it's safe to repeat. */
export async function checkInToConsultation(appointmentId: string) {
  const { status } = await appointmentService.getConsultation(appointmentId)
  const start = status === "booked" ? 0 : CHECK_IN_STEPS.indexOf(status) + 1
  // Anything further along means the consultation has already moved past check-in
  if (start === 0 && status !== "booked") return
  for (const next of CHECK_IN_STEPS.slice(start)) await appointmentService.transitionConsultation(appointmentId, next)
}

function useConsultationStatus(appointmentId: string | null) {
  const [status, setStatus] = useState<ConsultationStatus | null>(null)

  useEffect(() => {
    if (!appointmentId) return
    let active = true
    const load = () =>
      appointmentService.getConsultation(appointmentId).then(
        (session) => active && setStatus(session.status),
        // A missed update is picked up by the next one
        () => undefined
      )
    void load()
    const timer = window.setInterval(load, STATUS_POLL_MS)
    return () => {
      active = false
      window.clearInterval(timer)
      setStatus(null)
    }
  }, [appointmentId])

  return status
}

export function callStatusLabel(status: ConsultationStatus | null, phase: CallPhase, remote: RemoteParticipant | null, clinician: string) {
  if (status === "ended" || phase === "left") return "This consultation has ended"
  if (phase === "joining") return "Connecting you securely"
  if (phase === "joined") return remote ? "Connected" : `Waiting for ${clinician} to connect`
  if (status === "clinician_joining") return `${clinician} is joining`
  if (status === "reconnecting") return "Reconnecting"
  if (status && IN_CALL_STATUSES.includes(status)) return "Consultation in progress"
  return `Waiting for ${clinician} to join`
}

/** Plays one remote track; the element keeps playing as the track changes underneath it. */
export function RemoteTrack({ kind, track, className }: { kind: "video" | "audio"; track: MediaStreamTrack; className?: string }) {
  const ref = useRef<HTMLVideoElement & HTMLAudioElement>(null)

  useEffect(() => {
    if (ref.current) ref.current.srcObject = new MediaStream([track])
  }, [track])

  return kind === "video" ? <video ref={ref} autoPlay playsInline muted className={className} /> : <audio ref={ref} autoPlay />
}

interface ActiveCallValue {
  /** The appointment whose call is open, wherever the patient is in the portal */
  appointment: Appointment | null
  media: ReturnType<typeof useLocalMedia>
  status: ConsultationStatus | null
  call: ReturnType<typeof useDailyCall>
  start: (appointment: Appointment) => void
  /** Leave the call and, once it's under way, end the consultation */
  end: () => Promise<void>
  /** Close the call once it has ended */
  dismiss: () => void
}

const ActiveCallContext = createContext<ActiveCallValue | null>(null)

export function useActiveCall() {
  const value = useContext(ActiveCallContext)
  if (!value) throw new Error("useActiveCall must be used inside ActiveCallProvider")
  return value
}

/**
 * Keeps a consultation call open across the portal, so the patient can minimise it and look
 * something up without dropping the call. The clinician's audio plays from here, whichever page
 * is showing.
 */
export function ActiveCallProvider({ children }: { children: React.ReactNode }) {
  const [appointment, setAppointment] = useState<Appointment | null>(null)
  const media = useLocalMedia(Boolean(appointment))
  const status = useConsultationStatus(appointment?.id ?? null)
  const call = useDailyCall("consultation", appointment?.id ?? null, Boolean(status && JOINABLE_STATUSES.includes(status)), media)
  const { leave } = call

  const start = useCallback((next: Appointment) => {
    setAppointment((current) => (current?.id === next.id ? current : next))
  }, [])

  const end = useCallback(async () => {
    if (!appointment) return
    await leave()
    if (status && IN_CALL_STATUSES.includes(status)) await appointmentService.transitionConsultation(appointment.id, "ended").catch(() => undefined)
    setAppointment(null)
  }, [appointment, leave, status])

  const dismiss = useCallback(() => setAppointment(null), [])

  // Closing or reloading the tab would drop the call, so the browser asks first
  useEffect(() => {
    if (call.phase !== "joined") return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [call.phase])

  return (
    <ActiveCallContext.Provider value={{ appointment, media, status, call, start, end, dismiss }}>
      {children}
      {call.remote?.audioTrack && <RemoteTrack kind="audio" track={call.remote.audioTrack} />}
      <MiniCall />
    </ActiveCallContext.Provider>
  )
}

const MINI_BUTTON = cn("w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed", FOCUS_RING)

/** The minimised call, shown in the corner of every other portal page. */
function MiniCall() {
  const pathname = usePathname()
  const { appointment, media, status, call, end, dismiss } = useActiveCall()
  if (!appointment || pathname === callPagePath(appointment)) return null

  const clinician = clinicianName(appointment)
  const callPage = callPagePath(appointment)
  const hasEnded = status === "ended" || call.phase === "left"
  const toggle = cn(MINI_BUTTON, "bg-white/15 hover:bg-white/25 text-white")

  return (
    <section
      aria-label={`Your call with ${clinician}`}
      className="fixed z-[45] bottom-4 right-4 w-[200px] sm:w-[260px] rounded-2xl overflow-hidden bg-[#0D2438] text-white shadow-2xl ring-1 ring-white/10"
    >
      <Link href={callPage} aria-label="Return to your call" className={cn("relative block aspect-[4/3] bg-gradient-to-br from-[#1B3A5C] to-[#0D2438]", FOCUS_RING)}>
        {call.remote?.videoTrack && !hasEnded ? (
          <RemoteTrack kind="video" track={call.remote.videoTrack} className="absolute inset-0 w-full h-full object-cover" />
        ) : (
          <span aria-hidden className="absolute inset-0 flex items-center justify-center">
            <span className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center text-2xl font-bold">{getInitials(clinician)}</span>
          </span>
        )}
      </Link>
      <div className="px-3 pt-2.5 pb-3">
        <p className="text-sm font-semibold leading-snug truncate">{clinician}</p>
        <p role="status" className="text-xs text-slate-300 leading-snug truncate">
          {callStatusLabel(status, call.phase, call.remote, clinician)}
        </p>
        <div className="mt-2.5 flex items-center justify-between gap-2">
          {hasEnded ? (
            <button type="button" onClick={dismiss} className={cn("ml-auto inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold bg-white/15 hover:bg-white/25 cursor-pointer", FOCUS_RING)}>
              <X className="w-4 h-4" aria-hidden />
              Close
            </button>
          ) : (
            <>
              <button type="button" onClick={media.toggleMuted} disabled={!media.stream} aria-label={media.isMuted ? "Unmute" : "Mute"} aria-pressed={media.isMuted} className={toggle}>
                {media.isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={media.toggleCamera}
                disabled={!media.stream}
                aria-label={media.isCameraOff ? "Turn camera on" : "Turn camera off"}
                aria-pressed={media.isCameraOff}
                className={toggle}
              >
                {media.isCameraOff ? <VideoOff className="w-4 h-4" /> : <Video className="w-4 h-4" />}
              </button>
              <Link href={callPage} aria-label="Expand call" className={toggle}>
                <Maximize2 className="w-4 h-4" />
              </Link>
              <button type="button" onClick={() => void end()} aria-label="End call" className={cn(MINI_BUTTON, "bg-[#FF3B5C] hover:bg-[#E72F4F] text-white")}>
                <PhoneOff className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
