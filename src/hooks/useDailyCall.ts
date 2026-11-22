"use client"

import { useEffect, useState } from "react"
import Daily, { type DailyCall, type DailyParticipant } from "@daily-co/daily-js"
import type { ApiError } from "@/lib/api-client"
import type { useLocalMedia } from "@/hooks/useLocalMedia"
import { appointmentService, type ConsultationJoinCredentials } from "@/services/appointment.service"
import { callService } from "@/services/call.service"

export type CallPhase = "idle" | "joining" | "joined" | "left" | "failed"

/** A consultation for a booked appointment, or a call from the LifeCome team the patient answered */
export type CallKind = "consultation" | "team"

export interface RemoteParticipant {
  name: string
  videoTrack: MediaStreamTrack | null
  audioTrack: MediaStreamTrack | null
}

// The API answers 409 until the clinician starts the call; the next status poll tries again
const NOT_STARTED = "CONSULTATION_NOT_STARTED"
// A team call that ended before the patient got in
const CALL_ENDED = "CALL_NOT_AVAILABLE"
const RETRY_MS = 5000
const UNAVAILABLE_MESSAGE = "We couldn't connect your call. Check your internet connection and try again."

const playable = (track: DailyParticipant["tracks"]["video"]) => (track.state === "playable" ? track.persistentTrack ?? track.track ?? null : null)

function remoteOf(call: DailyCall): RemoteParticipant | null {
  const other = Object.values(call.participants()).find((participant) => !participant.local)
  if (!other) return null
  return { name: other.user_name, videoTrack: playable(other.tracks.video), audioTrack: playable(other.tracks.audio) }
}

const credentialsFor = async (kind: CallKind, id: string): Promise<ConsultationJoinCredentials> =>
  kind === "team" ? (await callService.answer(id)).credentials : appointmentService.joinConsultation(id)

/**
 * The secure video call with the clinician or the LifeCome team. It joins once `shouldJoin` is true
 * (the clinician has started the call, or the patient answered) and the patient's devices have been
 * asked for, and reuses those devices so the browser doesn't ask for permission a second time. The
 * call is left when the page is.
 */
export function useDailyCall(kind: CallKind, id: string | null, shouldJoin: boolean, media: ReturnType<typeof useLocalMedia>) {
  const [call, setCall] = useState<DailyCall | null>(null)
  const [phase, setPhase] = useState<CallPhase>("idle")
  const [remote, setRemote] = useState<RemoteParticipant | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const devicesReady = Boolean(media.stream) || media.isBlocked

  useEffect(() => {
    if (!id || !shouldJoin || !devicesReady) return
    let active = true
    let instance: DailyCall | null = null

    const refresh = () => {
      if (active && instance) setRemote(remoteOf(instance))
    }

    credentialsFor(kind, id)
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
        if ("code" in reason && reason.code === CALL_ENDED) {
          setPhase("left")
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
  }, [kind, id, shouldJoin, devicesReady, attempt])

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
  const shownPhase: CallPhase = phase === "idle" && id && shouldJoin && devicesReady ? "joining" : phase

  return { phase: shownPhase, remote, error, leave, retry }
}
