import { Apple, Flower2, Leaf, Weight } from "lucide-react"
import type { Appointment } from "@/types"
import { ROUTES } from "./constants"

// Wellbeing sessions are ordinary appointments: each service is a clinical service in the API's
// catalogue (found by `code`, which also holds its fee), booked with a wellbeing practitioner.
const SESSION = { format: "Online or in person", length: "30 minutes" }
const SESSION_MINUTES = 30

export const WELLBEING_SERVICES = {
  "lifestyle-coaching": { title: "Lifestyle coaching", icon: Leaf, code: "wellbeing-lifestyle-coaching", ...SESSION },
  "weight-loss": { title: "Weight loss", icon: Weight, code: "wellbeing-weight-loss", ...SESSION },
  "healthy-eating": { title: "Healthy eating support", icon: Apple, code: "wellbeing-healthy-eating", ...SESSION },
  "stress-relaxation": { title: "Stress & relaxation", icon: Flower2, code: "wellbeing-stress-relaxation", ...SESSION },
}

export type WellbeingServiceId = keyof typeof WELLBEING_SERVICES

export const isWellbeingService = (value: string): value is WellbeingServiceId => Object.hasOwn(WELLBEING_SERVICES, value)

/** The specialty the API lists wellbeing practitioners under */
export const WELLBEING_SPECIALTY = "Wellbeing Practitioner"

export const WELLBEING_PLAN_PATH = `${ROUTES.PORTAL.WELLBEING}/plan`
export const WELLBEING_CHECK_IN_PATH = `${WELLBEING_PLAN_PATH}/check-in`
export const WELLBEING_SESSIONS_PATH = `${ROUTES.PORTAL.WELLBEING}/sessions`
export const WELLBEING_MESSAGE_PATH = `${ROUTES.PORTAL.NEW_MESSAGE}?team=wellbeing&topic=wellbeing_coaching`

/** The weekly check-in asks for a rating from 1 (needs support) to this */
export const CHECK_IN_SCALE = 5

// Nested so the portal's Back link walks back through the booking one step at a time
const STEP_PATHS = {
  practitioner: "/practitioner",
  session: "/practitioner/session",
  review: "/practitioner/session/review",
  // In person: choose a branch, then a time there (which comes with its practitioner), then review
  branch: "/in-person",
  branchSession: "/in-person/session",
  branchReview: "/in-person/session/review",
}

export type WellbeingStep = keyof typeof STEP_PATHS

/**
 * A step of the booking. Later steps carry what's been chosen: the practitioner, the time and, for an
 * in-person session, the branch.
 */
export function wellbeingPath(service: WellbeingServiceId, step?: WellbeingStep, choice?: { practitioner?: string; slot?: string; clinic?: string }) {
  const path = `${ROUTES.PORTAL.WELLBEING}/${service}${step ? STEP_PATHS[step] : ""}`
  if (!choice) return path
  const query = new URLSearchParams()
  if (choice.clinic) query.set("clinic", choice.clinic)
  if (choice.practitioner) query.set("practitioner", choice.practitioner)
  if (choice.slot) query.set("slot", choice.slot)
  return `${path}?${query}`
}

export const wellbeingSessionPath = (id: string, step?: "confirmed" | "reschedule" | "cancel" | "join") =>
  `${ROUTES.PORTAL.WELLBEING}/sessions/${encodeURIComponent(id)}${step ? `/${step}` : ""}`

const toIcsTime = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, "")
const escapeIcsText = (text: string) => text.replace(/([\\,;])/g, "\\$1").replace(/\r?\n/g, "\\n")

/** A calendar file for the session as a download link, or null until it has a start time. */
export function getCalendarHref(session: Appointment) {
  if (!session.startsAt) return null
  const start = new Date(session.startsAt).getTime()
  const end = start + (session.durationMinutes ?? SESSION_MINUTES) * 60_000
  const title = session.serviceName || "Wellbeing session"
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//LifeCome Health//Wellbeing//EN",
    "BEGIN:VEVENT",
    `UID:${session.id}@lifecome-health`,
    `DTSTAMP:${toIcsTime(start)}`,
    `DTSTART:${toIcsTime(start)}`,
    `DTEND:${toIcsTime(end)}`,
    `SUMMARY:${escapeIcsText(session.providerName ? `${title} with ${session.providerName}` : title)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ]
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(lines.join("\r\n"))}`
}
