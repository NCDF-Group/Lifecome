"use client"

import React, { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Info, Lock } from "lucide-react"
import { Notice } from "@/components/portal/messages/shared"
import { ErrorState, LoadingCards } from "@/components/portal/ui"
import { getApiErrorMessage } from "@/lib/api-client"
import { formatFee } from "@/lib/appointments"
import { FUNDING_OPTIONS } from "@/lib/funding"
import { appointmentService } from "@/services/appointment.service"
import type { Appointment } from "@/types"
import { actionButtonClass } from "./shared"

/**
 * Sends the patient to Stripe to pay for a new booking. Stripe returns them to `successPath`, or to
 * `cancelPath` (the booking's own page) if they leave without paying, where they can pay again.
 */
export async function goToPayment(appointmentId: string, paths: { successPath: string; cancelPath: string }): Promise<"confirmed" | "redirected"> {
  const { checkoutUrl, confirmed } = await appointmentService.startPayment(appointmentId, paths)
  if (confirmed || !checkoutUrl) return "confirmed"
  window.location.assign(checkoutUrl)
  return "redirected"
}

/** The note shown before paying: where the card is entered and that saved cards are offered */
export function StripeNotice() {
  return (
    <Notice icon={Lock}>
      You&rsquo;ll pay on Stripe&rsquo;s secure page, where your saved cards are offered. LifeCome never sees or stores your card details.{" "}
      <Link href={FUNDING_OPTIONS.selfPay.href} className="font-semibold text-[#0062F5] underline underline-offset-2">
        {FUNDING_OPTIONS.selfPay.action}
      </Link>
    </Notice>
  )
}

/** For a booking held but not yet paid for: pay now to confirm it. */
export function PayToConfirm({
  appointment,
  successPath,
  cancelPath,
  paymentCancelled,
  onConfirmed,
}: {
  appointment: Appointment
  successPath: string
  cancelPath: string
  paymentCancelled: boolean
  onConfirmed: () => void
}) {
  const [isOpening, setIsOpening] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fee = formatFee(appointment)

  const pay = async () => {
    setError(null)
    setIsOpening(true)
    try {
      if ((await goToPayment(appointment.id, { successPath, cancelPath })) === "confirmed") onConfirmed()
    } catch (cause) {
      setError(getApiErrorMessage(cause, "We couldn't open the payment page. Please try again."))
      setIsOpening(false)
    }
  }

  return (
    <section aria-labelledby="pay-to-confirm" className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50/60 p-4 sm:p-5">
      <h2 id="pay-to-confirm" className="text-base sm:text-[17px] font-bold text-slate-900">
        Pay to confirm your booking
      </h2>
      <p className="text-sm sm:text-[15px] text-slate-600">
        {paymentCancelled ? "Your payment wasn't completed, so nothing has been charged. " : ""}
        We&rsquo;re holding this time for you while you pay. If you don&rsquo;t, it&rsquo;s released for someone else.
      </p>
      {error && <ErrorState message={error} />}
      <button type="button" onClick={pay} disabled={isOpening} className={actionButtonClass("primary", "justify-center")}>
        <Lock className="w-5 h-5" aria-hidden />
        {isOpening ? "Opening secure payment…" : fee ? `Pay ${fee} to confirm` : "Pay to confirm"}
      </button>
      <StripeNotice />
    </section>
  )
}

/**
 * Back from Stripe with its session id: checks the payment once, then shows the page as usual.
 * Renders a short "confirming" state meanwhile.
 */
export function useConfirmPayment(appointmentId: string, sessionId: string | undefined, onDone: () => void) {
  const [isConfirming, setIsConfirming] = useState(Boolean(sessionId))
  const [error, setError] = useState<string | null>(null)
  const startedRef = useRef(false)

  useEffect(() => {
    if (!sessionId || startedRef.current) return
    startedRef.current = true
    appointmentService
      .confirmPayment(appointmentId, sessionId)
      .catch((cause) => setError(getApiErrorMessage(cause, "We couldn't check your payment. Please refresh this page.")))
      .finally(() => {
        setIsConfirming(false)
        onDone()
      })
  }, [appointmentId, sessionId, onDone])

  const view = isConfirming ? <LoadingCards count={1} label="Confirming your payment" /> : error ? <Notice icon={Info}>{error}</Notice> : null
  return { isConfirming, view }
}
