"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { CalendarX, Clock, FileText, Info, MessageCircle, Mic, MicOff, PhoneOff, Video, VideoOff } from "lucide-react"
import { AppointmentFallback } from "@/components/portal/appointments/shared"
import { Notice } from "@/components/portal/messages/shared"
import { callStatusLabel, checkInToConsultation, clinicianName, useActiveCall } from "@/components/portal/video/ActiveCall"
import { CALL_CONTROL, CALL_CONTROL_ICON, CallControl, CallStage } from "@/components/portal/video/CallStage"
import { EmptyState, FOCUS_RING, PageContainer, PageHeader } from "@/components/portal/ui"
import { useWellbeingSession } from "@/hooks/useWellbeingSession"
import { canManage, formatTime, getCategoryLabels } from "@/lib/appointments"
import { cn } from "@/lib/utils"
import { WELLBEING_MESSAGE_PATH, WELLBEING_PLAN_PATH, wellbeingSessionPath } from "@/lib/wellbeing"
import type { Appointment } from "@/types"
import { ServiceRow } from "../shared"

/** Only mounted for a session that can be joined, so the camera prompt never appears otherwise. */
function VideoRoom({ session }: { session: Appointment }) {
  const router = useRouter()
  // The call lives with the portal, not this page, so it carries on if the patient opens Chat or another page
  const { media, status, call, start, end: endCall } = useActiveCall()
  const { stream, isBlocked, isMuted, isCameraOff, toggleMuted, toggleCamera } = media
  const practitioner = clinicianName(session)
  const [isEnding, setIsEnding] = useState(false)
  const hasEnded = status === "ended" || call.phase === "left"

  // Tell the practitioner the patient is waiting (best effort), then open the call; Daily joins once they start it
  useEffect(() => {
    let active = true
    void checkInToConsultation(session.id)
      .catch(() => undefined)
      .then(() => active && start(session))
    return () => {
      active = false
    }
  }, [session, start])

  const end = async () => {
    setIsEnding(true)
    await endCall()
    router.push(wellbeingSessionPath(session.id))
  }

  return (
    <PageContainer narrow className="space-y-4 sm:space-y-4">
      <div>
        <PageHeader title="Wellbeing video session" description={session.serviceName || "Wellbeing session"} />
        {session.startsAt && (
          <p className="mt-1 flex items-center gap-1.5 text-sm sm:text-[15px] font-semibold text-slate-900">
            <Clock className="w-4 h-4 text-slate-400" aria-hidden />
            {formatTime(session.startsAt)} UK time
          </p>
        )}
      </div>

      {call.error && (
        <Notice icon={Info}>
          {call.error}{" "}
          <button type="button" onClick={call.retry} className={cn("font-semibold text-[#0062F5] hover:underline cursor-pointer rounded", FOCUS_RING)}>
            Try again
          </button>
        </Notice>
      )}

      <CallStage
        media={media}
        name={practitioner}
        title={callStatusLabel(status, call.phase, call.remote, practitioner)}
        remoteVideo={hasEnded ? null : call.remote?.videoTrack}
        footer={
          <>
            <p className="text-sm sm:text-base font-semibold leading-snug">{practitioner}</p>
            <p className="text-xs sm:text-sm text-slate-200 leading-snug">{getCategoryLabels(session).clinician}</p>
          </>
        }
      >
        {hasEnded ? (
          <p>Thank you for joining. You can see your plan and next steps below.</p>
        ) : (
          <p>Keep this page open. {practitioner} will start the session and you&apos;ll be connected automatically.</p>
        )}
      </CallStage>

      {isBlocked && (
        <Notice icon={Info}>We couldn&apos;t use your camera or microphone. Check that your browser has permission to use them, then reload this page.</Notice>
      )}

      <div className="grid grid-cols-4 gap-1 pt-1">
        <div className="flex justify-center">
          <CallControl label={isMuted ? "Unmute" : "Mute"} icon={isMuted ? MicOff : Mic} pressed={isMuted} disabled={!stream || hasEnded} onClick={toggleMuted} />
        </div>
        <div className="flex justify-center">
          <CallControl label="Camera" icon={isCameraOff ? VideoOff : Video} pressed={isCameraOff} disabled={!stream || hasEnded} onClick={toggleCamera} />
        </div>
        <div className="flex justify-center">
          <Link href={WELLBEING_MESSAGE_PATH} className={CALL_CONTROL}>
            <span aria-hidden className={cn(CALL_CONTROL_ICON, "text-white bg-slate-700 hover:bg-slate-800")}>
              <MessageCircle className="w-5 h-5" />
            </span>
            Chat
          </Link>
        </div>
        <div className="flex justify-center">
          <button type="button" onClick={end} disabled={isEnding} className={CALL_CONTROL}>
            <span aria-hidden className={cn(CALL_CONTROL_ICON, "text-white bg-red-500 hover:bg-red-600")}>
              <PhoneOff className="w-5 h-5" />
            </span>
            {hasEnded ? "Leave" : "End session"}
          </button>
        </div>
      </div>

      {!hasEnded && <p className="text-center text-sm text-slate-500">You can open Chat or another page. The session stays connected.</p>}

      <ServiceRow
        item={{
          title: "View my plan after session",
          description: "See your agreed support plan.",
          href: WELLBEING_PLAN_PATH,
          icon: FileText,
          tone: "blue",
        }}
      />
    </PageContainer>
  )
}

export function VideoSession({ id }: { id: string }) {
  const { session, error, reload } = useWellbeingSession(id)
  if (!session) return <AppointmentFallback error={error} onRetry={reload} />

  if (!canManage(session) || session.consultationMode !== "video" || session.status !== "confirmed") {
    return (
      <PageContainer narrow>
        <PageHeader title="Wellbeing video session" />
        <EmptyState
          icon={CalendarX}
          title="This session can't be joined"
          description={
            session.status === "slot_held"
              ? "Pay for this session to confirm it, then you can join."
              : "It isn't a video session, or it has already taken place or been cancelled."
          }
          action={
            <Link href={wellbeingSessionPath(id)} className="text-sm font-semibold text-[#0062F5] hover:underline">
              View session
            </Link>
          }
        />
      </PageContainer>
    )
  }

  return <VideoRoom session={session} />
}
