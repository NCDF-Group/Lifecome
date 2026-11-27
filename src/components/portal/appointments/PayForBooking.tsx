"use client"

import React, { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { CalendarX, Info, Lock } from "lucide-react"
import { Notice } from "@/components/portal/messages/shared"
import { EmptyState, LoadingCards, PageContainer } from "@/components/portal/ui"
import { getApiErrorMessage } from "@/lib/api-client"
import { FUNDING_OPTIONS } from "@/lib/funding"
import { appointmentService } from "@/services/appointment.service"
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

/**
 * A booking that was never paid for isn't a booking: its time was only held. If the patient reaches
 * one (an old link, or the browser's Back button), they're told so and sent to book again.
 */
export function UnpaidBooking({ bookHref }: { bookHref: string }) {
  return (
    <PageContainer narrow>
      <EmptyState
        icon={CalendarX}
        title="This booking wasn't completed"
        description="It wasn't paid for, so nothing has been charged and the time isn't booked."
        action={
          <Link href={bookHref} className={actionButtonClass("primary", "justify-center px-5")}>
            Book again
          </Link>
        }
      />
    </PageContainer>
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
