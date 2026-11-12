"use client"

import { useMemo, useSyncExternalStore } from "react"
import { SAMPLE_SESSION_ID } from "@/lib/wellbeing"
import type { Appointment } from "@/types"
import { useAppointment } from "./useAppointments"

// Kept for this tab only, so a sample never outlives the visit or reaches the API
const SAMPLE_KEY = "lifecome_sample_wellbeing_session"
const CHECK_IN_KEY = "lifecome_sample_wellbeing_check_in"
const noopSubscribe = () => () => {}

function read(key: string) {
  try {
    return window.sessionStorage.getItem(key)
  } catch {
    return null
  }
}

export function saveSampleSession(session: Appointment) {
  try {
    window.sessionStorage.setItem(SAMPLE_KEY, JSON.stringify(session))
  } catch {
    // Storage blocked; the session screens explain that the sample has ended
  }
}

export function clearSampleSession() {
  try {
    window.sessionStorage.removeItem(SAMPLE_KEY)
  } catch {
    // Nothing stored to clear
  }
}

export interface SampleCheckIn {
  completedAt: string
  /** 1 to CHECK_IN_SCALE */
  rating: number | null
}

/**
 * Only the date and the rating are kept, in this tab, for the plan's summary.
 * No one can read a check-in yet, so the patient's written answers aren't stored.
 */
export function saveSampleCheckIn(rating: number) {
  try {
    window.sessionStorage.setItem(CHECK_IN_KEY, JSON.stringify({ completedAt: new Date().toISOString(), rating } satisfies SampleCheckIn))
  } catch {
    // Storage blocked; the plan keeps showing the check-in as not completed
  }
}

function parseCheckIn(stored: string | null): SampleCheckIn | null {
  if (!stored) return null
  try {
    const value = JSON.parse(stored) as Partial<SampleCheckIn>
    return { completedAt: String(value.completedAt ?? ""), rating: typeof value.rating === "number" ? value.rating : null }
  } catch {
    // Saved before ratings were kept: just the date
    return { completedAt: stored, rating: null }
  }
}

/** This tab's latest check-in, if it has completed one. */
export function useSampleCheckIn() {
  const stored = useSyncExternalStore(noopSubscribe, () => read(CHECK_IN_KEY), () => null)
  return useMemo(() => parseCheckIn(stored), [stored])
}

/** This tab's sample booking: null when there isn't one, undefined until the browser takes over. */
export function useSampleSession() {
  const stored = useSyncExternalStore(noopSubscribe, () => read(SAMPLE_KEY), () => undefined)
  return useMemo(() => (stored === undefined ? undefined : stored ? (JSON.parse(stored) as Appointment) : null), [stored])
}

/** A real wellbeing appointment from the API, or the tab's sample booking. */
export function useWellbeingSession(id: string) {
  const isSample = id === SAMPLE_SESSION_ID
  const appointment = useAppointment(isSample ? null : id)
  // undefined until the browser takes over, as the server can't see this tab's storage
  const stored = useSyncExternalStore(noopSubscribe, () => read(SAMPLE_KEY), () => undefined)
  const sample = useMemo(() => (stored ? (JSON.parse(stored) as Appointment) : null), [stored])

  if (!isSample) return { session: appointment.data, error: appointment.error, reload: appointment.reload, isSample }
  return {
    session: sample,
    error: stored === null ? "This sample session has ended. Please start a new booking." : null,
    reload: appointment.reload,
    isSample,
  }
}
