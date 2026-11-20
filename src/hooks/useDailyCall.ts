"use client"

import { useEffect, useState } from "react"
import Daily, { type DailyCall, type DailyParticipant } from "@daily-co/daily-js"
import type { ApiError } from "@/lib/api-client"
import type { useLocalMedia } from "@/hooks/useLocalMedia"
import { appointmentService } from "@/services/appointment.service"

export type CallPhase = "idle" | "joining" | "joined" | "left" | "failed"

export interface RemoteParticipant {
  name: string
  videoTrack: MediaStreamTrack | null
  audioTrack: MediaStreamTrack | null
}

// The API answers 409 until the clinician starts the call; the next status poll tries again
const NOT_STARTED = "CONSULTATION_NOT_STARTED"
const RETRY_MS = 5000
const UNAVAILABLE_MESSAGE = "We couldn't connect your call. Check your internet connection and try again."

const playable = (track: DailyParticipant["tracks"]["video"]) => (track.state === "playable" ? track.persistentTrack ?? track.track ?? null : null)

function remoteOf(call: DailyCall): RemoteParticipant | null {
  const other = Object.values(call.participants()).find((participant) => !participant.local)
  if (!other) return null
  return { name: other.user_name, videoTrack: playable(other.tracks.video), audioTrack: playable(other.tracks.audio) }
}

/**
 * The secure video call with the clinician. It joins once `shouldJoin` is true (the clinician has
 * started the call) and the patient's devices have been asked for, and reuses those devices so the
 * browser doesn't ask for permission a second time. The call is left when the page is.
 */
export function useDailyCall(appointmentId: string | null, shouldJoin: boolean, media: ReturnType<typeof useLocalMedia>) {
  const [call, setCall] = useState<DailyCall | null>(null)
  const [phase, setPhase] = useState<CallPhase>("idle")
  const [remote, setRemote] = useState<RemoteParticipant | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const devicesReady = Boolean(media.stream) || media.isBlocked

  useEffect(() => {
    if (!appointmentId || !shouldJoin || !devicesReady) return
    let active = true
    let instance: DailyCall | null = null

    const refresh = () => {
      if (active && instance) setRemote(remoteOf(instance))
    }

    appointmentService
      .joinConsultation(appointmentId)
      .then(async ({ roomUrl, token }) => {
        if (!active) return
        // A patient whose devices are blocked can still see and hear their clinician
        const videoTrack = media.stream?.getVideoTracks()[0]
        const audioTrack = media.stream?.getAudioTracks()[0]
        instance = Daily.createCallObject({
          // React may mount this twice while the previous instance is still being destroyed
          allowMultipleCallInstances: true,
          videoSource: videoTrack ?? false,
          audioSource: audioTrack ?? false,
          subscribeToTracksAutomatically: true,
        })
        instance
          .on("participant-joined", refresh)
          .on("participant-updated", refresh)
          .on("participant-left", refresh)
          .on("track-started", refresh)
          .on("track-stopped", refresh)
          .on("left-meeting", () => {
            if (active) setPhase("left")
          })
          .on("error", () => {
            if (!active) return
            setError(UNAVAILABLE_MESSAGE)
            setPhase("failed")
          })
        setCall(instance)
        await instance.join({ url: roomUrl, token, startVideoOff: media.isCameraOff, startAudioOff: media.isMuted })
        if (!active) return
        setPhase("joined")
        refresh()
      })
      .catch((reason: ApiError | Error) => {
        if (!active) return
        if ("code" in reason && reason.code === NOT_STARTED) {
          setPhase("idle")
          window.setTimeout(() => active && setAttempt((count) => count + 1), RETRY_MS)
          return
        }
        setError("code" in reason && reason.status === 503 ? reason.message : UNAVAILABLE_MESSAGE)
        setPhase("failed")
      })

    return () => {
      active = false
      setCall(null)
      setRemote(null)
      setPhase("idle")
      setError(null)
      if (instance) {
        const leaving = instance
        void leaving.leave().catch(() => undefined).finally(() => leaving.destroy())
      }
    }
    // The devices' on/off state is only read when joining; it's kept in step below afterwards
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appointmentId, shouldJoin, devicesReady, attempt])

  // Keep the call in step with the patient's mute and camera buttons
  useEffect(() => {
    if (phase !== "joined" || !call) return
    call.setLocalAudio(!media.isMuted)
    call.setLocalVideo(!media.isCameraOff)
  }, [call, phase, media.isMuted, media.isCameraOff])

  /** Leave the call now, before the page is left. */
  const leave = async () => {
    if (call && !call.isDestroyed()) await call.leave().catch(() => undefined)
  }

  const retry = () => {
    setError(null)
    setPhase("idle")
    setAttempt((count) => count + 1)
  }

  // Between being allowed in and the call answering, the patient is being connected
  const shownPhase: CallPhase = phase === "idle" && appointmentId && shouldJoin && devicesReady ? "joining" : phase

  return { phase: shownPhase, remote, error, leave, retry }
}
