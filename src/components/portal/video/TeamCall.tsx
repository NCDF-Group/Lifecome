"use client"

import React, { useCallback, useEffect, useRef, useState } from "react"
import { Maximize2, Mic, MicOff, Minimize2, Phone, PhoneOff, Video, VideoOff, X } from "lucide-react"
import { FOCUS_RING } from "@/components/portal/ui"
import { RemoteTrack, useActiveCall } from "@/components/portal/video/ActiveCall"
import { SelfView } from "@/components/portal/video/CallStage"
import { useAuth } from "@/context/AuthContext"
import { useDailyCall } from "@/hooks/useDailyCall"
import { useLocalMedia } from "@/hooks/useLocalMedia"
import { getInitials } from "@/lib/appointments"
import { cn } from "@/lib/utils"
import { callService, ENDED_CALL_STATUSES, type TeamCall, type TeamCallStatus } from "@/services/call.service"

const INCOMING_POLL_MS = 4000
const STATUS_POLL_MS = 4000
// Lets an answered call carry on after the page is reloaded, in this tab only
const STORAGE_KEY = "lifecome.teamCall"
const BLOCKED_MESSAGE = "We can't use your camera or microphone. Allow access in your browser settings, then reload this page."

const ROUND = cn("rounded-full flex items-center justify-center cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed", FOCUS_RING)
const BIG_BUTTON = cn(ROUND, "w-14 h-14 sm:w-16 sm:h-16")
const BIG_TOGGLE = cn(BIG_BUTTON, "bg-white/15 hover:bg-white/25 text-white")
const MINI_BUTTON = cn(ROUND, "w-9 h-9")
const MINI_TOGGLE = cn(MINI_BUTTON, "bg-white/15 hover:bg-white/25 text-white")
const END_COLOURS = "bg-[#FF3B5C] hover:bg-[#E72F4F] text-white"

function storedCallId(): string | null {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function storeCallId(id: string | null) {
  try {
    if (id) window.sessionStorage.setItem(STORAGE_KEY, id)
    else window.sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Without storage, a reload just ends the call on this side
  }
}

/** A UK-style double ring while a call is coming in. Best effort: browsers may keep it silent. */
function useRingtone(ringing: boolean) {
  useEffect(() => {
    if (!ringing) return
    let context: AudioContext | null = null
    try {
      context = new AudioContext()
    } catch {
      return
    }
    const audio = context
    const ring = () => {
      if (audio.state === "suspended") void audio.resume().catch(() => undefined)
      const start = audio.currentTime
      for (const offset of [0, 0.6]) {
        const gain = audio.createGain()
        gain.gain.setValueAtTime(0.06, start + offset)
        gain.gain.setValueAtTime(0, start + offset + 0.4)
        gain.connect(audio.destination)
        for (const frequency of [400, 450]) {
          const tone = audio.createOscillator()
          tone.frequency.value = frequency
          tone.connect(gain)
          tone.start(start + offset)
          tone.stop(start + offset + 0.4)
        }
      }
      navigator.vibrate?.([400, 200, 400])
    }
    ring()
    const timer = window.setInterval(ring, 3000)
    return () => {
      window.clearInterval(timer)
      void audio.close().catch(() => undefined)
    }
  }, [ringing])
}

/** Asks the API every few seconds whether the LifeCome team is calling. */
function useIncomingCall(enabled: boolean) {
  const [incoming, setIncoming] = useState<TeamCall | null>(null)
  // Calls already answered or declined here, so a slow decline never rings again
  const handled = useRef(new Set<string>())

  useEffect(() => {
    if (!enabled) return
    let active = true
    const load = () =>
      callService.incoming().then(
        (call) => active && setIncoming(call && !handled.current.has(call.id) ? call : null),
        // A missed check is picked up by the next one
        () => undefined
      )
    void load()
    const timer = window.setInterval(load, INCOMING_POLL_MS)
    return () => {
      active = false
      window.clearInterval(timer)
      setIncoming(null)
    }
  }, [enabled])

  const handle = useCallback((id: string) => {
    handled.current.add(id)
    setIncoming(null)
  }, [])

  return { incoming, handle }
}

function IncomingCall({ call, onAnswer, onDecline }: { call: TeamCall; onAnswer: () => void; onDecline: () => void }) {
  useRingtone(true)

  return (
    <section
      role="alertdialog"
      aria-labelledby="incoming-call-title"
      aria-describedby="incoming-call-description"
      className="fixed z-[60] inset-x-4 bottom-4 sm:inset-x-auto sm:right-4 sm:w-[340px] rounded-2xl bg-[#0D2438] text-white shadow-2xl ring-1 ring-white/10 p-4"
    >
      <div className="flex items-center gap-3">
        <span aria-hidden className="relative w-12 h-12 shrink-0 rounded-full bg-white/20 flex items-center justify-center text-lg font-bold">
          <span className="absolute inset-0 rounded-full ring-2 ring-[#22C55E] motion-safe:animate-ping" />
          {getInitials(call.callerName)}
        </span>
        <div className="min-w-0">
          <p id="incoming-call-title" className="font-semibold leading-snug truncate">
            {call.callerName}
          </p>
          <p id="incoming-call-description" className="text-sm text-slate-300 leading-snug">
            Video call from LifeCome Health
          </p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button type="button" onClick={onDecline} className={cn("inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold cursor-pointer", END_COLOURS, FOCUS_RING)}>
          <PhoneOff className="w-4 h-4" aria-hidden />
          Decline
        </button>
        <button
          type="button"
          onClick={onAnswer}
          className={cn("inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold cursor-pointer bg-[#16A34A] hover:bg-[#15803D] text-white", FOCUS_RING)}
        >
          <Video className="w-4 h-4" aria-hidden />
          Answer
        </button>
      </div>
    </section>
  )
}

/**
 * Calls from the LifeCome team. While the patient is signed in, an incoming call rings on whichever
 * portal page is open. Once answered, the call shows full screen and can be minimised to the corner
 * like a consultation, so the patient can look something up without dropping it.
 */
export function TeamCallHost() {
  const { isAuthenticated } = useAuth()
  // During a consultation the patient isn't rung; the caller sees the call as missed
  const { appointment } = useActiveCall()
  const [current, setCurrent] = useState<TeamCall | null>(null)
  const [status, setStatus] = useState<TeamCallStatus | null>(null)
  const [minimised, setMinimised] = useState(false)
  const { incoming, handle } = useIncomingCall(isAuthenticated && !current && !appointment)

  const statusEnded = Boolean(status && ENDED_CALL_STATUSES.includes(status))
  const media = useLocalMedia(Boolean(current) && !statusEnded)
  const call = useDailyCall("team", current?.id ?? null, Boolean(current) && !statusEnded, media)
  const hasEnded = statusEnded || call.phase === "left"

  // Carry on with a call answered before the page was reloaded
  useEffect(() => {
    if (!isAuthenticated) return
    const id = storedCallId()
    if (!id) return
    let active = true
    callService.get(id).then(
      (found) => {
        if (!active) return
        if (found.status !== "connected") return storeCallId(null)
        setStatus(found.status)
        setCurrent(found)
      },
      () => storeCallId(null)
    )
    return () => {
      active = false
    }
  }, [isAuthenticated])

  // Notice when the caller hangs up
  useEffect(() => {
    if (!current || statusEnded) return
    let active = true
    const timer = window.setInterval(
      () =>
        callService.get(current.id).then(
          (found) => active && setStatus(found.status),
          () => undefined
        ),
      STATUS_POLL_MS
    )
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [current, statusEnded])

  useEffect(() => {
    if (hasEnded) storeCallId(null)
  }, [hasEnded])

  // Closing or reloading the tab would drop the call, so the browser asks first
  useEffect(() => {
    if (call.phase !== "joined") return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [call.phase])

  const answer = (ringing: TeamCall) => {
    handle(ringing.id)
    storeCallId(ringing.id)
    setStatus("connected")
    setMinimised(false)
    setCurrent(ringing)
  }

  const decline = (ringing: TeamCall) => {
    handle(ringing.id)
    void callService.decline(ringing.id).catch(() => undefined)
  }

  const end = async () => {
    if (!current) return
    await call.leave()
    setStatus("ended")
    await callService.end(current.id).catch(() => undefined)
  }

  const close = () => {
    storeCallId(null)
    setCurrent(null)
    setStatus(null)
  }

  if (!current) return incoming ? <IncomingCall call={incoming} onAnswer={() => answer(incoming)} onDecline={() => decline(incoming)} /> : null

  const caller = current.callerName
  const label = hasEnded
    ? "This call has ended"
    : call.phase === "failed"
      ? "Call interrupted"
      : call.phase === "joined"
        ? call.remote
          ? "Connected"
          : `Connecting to ${caller}`
        : call.phase === "joining"
          ? "Connecting you securely"
          : "Connecting your camera and microphone"
  const remoteAudio = !hasEnded && call.remote?.audioTrack ? <RemoteTrack kind="audio" track={call.remote.audioTrack} /> : null
  const remoteVideo = !hasEnded ? call.remote?.videoTrack ?? null : null

  if (minimised) {
    return (
      <section aria-label={`Your call with ${caller}`} className="fixed z-[45] bottom-4 right-4 w-[200px] sm:w-[260px] rounded-2xl overflow-hidden bg-[#0D2438] text-white shadow-2xl ring-1 ring-white/10">
        {remoteAudio}
        <button type="button" onClick={() => setMinimised(false)} aria-label="Return to your call" className={cn("relative block w-full aspect-[4/3] bg-gradient-to-br from-[#1B3A5C] to-[#0D2438] cursor-pointer", FOCUS_RING)}>
          {remoteVideo ? (
            <RemoteTrack kind="video" track={remoteVideo} className="absolute inset-0 w-full h-full object-cover" />
          ) : (
            <span aria-hidden className="absolute inset-0 flex items-center justify-center">
              <span className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center text-2xl font-bold">{getInitials(caller)}</span>
            </span>
          )}
        </button>
        <div className="px-3 pt-2.5 pb-3">
          <p className="text-sm font-semibold leading-snug truncate">{caller}</p>
          <p role="status" className="text-xs text-slate-300 leading-snug truncate">
            {label}
          </p>
          <div className="mt-2.5 flex items-center justify-between gap-2">
            {hasEnded ? (
              <button type="button" onClick={close} className={cn("ml-auto inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold bg-white/15 hover:bg-white/25 cursor-pointer", FOCUS_RING)}>
                <X className="w-4 h-4" aria-hidden />
                Close
              </button>
            ) : (
              <>
                <button type="button" onClick={media.toggleMuted} disabled={!media.stream} aria-label={media.isMuted ? "Unmute" : "Mute"} aria-pressed={media.isMuted} className={MINI_TOGGLE}>
                  {media.isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={media.toggleCamera}
                  disabled={!media.stream}
                  aria-label={media.isCameraOff ? "Turn camera on" : "Turn camera off"}
                  aria-pressed={media.isCameraOff}
                  className={MINI_TOGGLE}
                >
                  {media.isCameraOff ? <VideoOff className="w-4 h-4" /> : <Video className="w-4 h-4" />}
                </button>
                <button type="button" onClick={() => setMinimised(false)} aria-label="Expand call" className={MINI_TOGGLE}>
                  <Maximize2 className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => void end()} aria-label="End call" className={cn(MINI_BUTTON, END_COLOURS)}>
                  <PhoneOff className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </section>
    )
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={`Video call with ${caller}`} className="fixed inset-0 z-[60] bg-[#0D2438] text-white flex flex-col">
      {remoteAudio}
      <div className="relative flex-1 min-h-0 overflow-hidden bg-gradient-to-br from-[#1B3A5C] to-[#0D2438]">
        {remoteVideo ? (
          <RemoteTrack kind="video" track={remoteVideo} className="absolute inset-0 w-full h-full object-cover" />
        ) : (
          <span aria-hidden className="absolute inset-0 flex items-center justify-center">
            <span className="w-24 h-24 rounded-full bg-white/20 flex items-center justify-center text-3xl font-bold">{getInitials(caller)}</span>
          </span>
        )}
        {!hasEnded && <SelfView media={media} />}
        <div className="absolute left-3 bottom-3 right-3 sm:right-auto rounded-lg bg-slate-900/80 px-3.5 py-2">
          <p className="text-sm sm:text-base font-semibold leading-snug">{caller}</p>
          <p role="status" className="text-xs sm:text-sm text-slate-200 leading-snug">
            LifeCome Health · {label}
          </p>
        </div>
      </div>
      {!hasEnded && (media.isBlocked || call.error) && (
        <div className="px-4 pt-3 text-center text-sm text-slate-200 space-y-1">
          {media.isBlocked && <p>{BLOCKED_MESSAGE}</p>}
          {call.error && (
            <p>
              {call.error}{" "}
              <button type="button" onClick={call.retry} className={cn("font-semibold text-white underline cursor-pointer rounded", FOCUS_RING)}>
                Try again
              </button>
            </p>
          )}
        </div>
      )}
      <div className="flex justify-center gap-4 px-4 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {hasEnded ? (
          <button type="button" onClick={close} className={cn("inline-flex items-center gap-2 rounded-xl px-6 py-3 font-semibold bg-white text-[#0D2438] hover:bg-slate-100 cursor-pointer", FOCUS_RING)}>
            <X className="w-5 h-5" aria-hidden />
            Close
          </button>
        ) : (
          <>
            <button type="button" onClick={media.toggleMuted} disabled={!media.stream} aria-label={media.isMuted ? "Unmute" : "Mute"} aria-pressed={media.isMuted} className={BIG_TOGGLE}>
              {media.isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
            </button>
            <button
              type="button"
              onClick={media.toggleCamera}
              disabled={!media.stream}
              aria-label={media.isCameraOff ? "Turn camera on" : "Turn camera off"}
              aria-pressed={media.isCameraOff}
              className={BIG_TOGGLE}
            >
              {media.isCameraOff ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
            </button>
            <button type="button" onClick={() => setMinimised(true)} aria-label="Minimise call" title="Minimise call" className={BIG_TOGGLE}>
              <Minimize2 className="w-6 h-6" />
            </button>
            <button type="button" onClick={() => void end()} aria-label="End call" className={cn(BIG_BUTTON, END_COLOURS)}>
              <Phone className="w-6 h-6 rotate-[135deg]" />
            </button>
          </>
        )}
      </div>
    </div>
  )
}
