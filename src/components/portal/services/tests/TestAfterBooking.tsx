"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Clock } from "lucide-react"
import { SummaryList, actionButtonClass } from "@/components/portal/appointments/shared"
import { PageContainer, PageHeader, ErrorState, LoadingCards, StatusChip, TONES } from "@/components/portal/ui"
import { useResource } from "@/hooks/useResource"
import { getApiErrorMessage } from "@/lib/api-client"
import { formatLongDate, formatTime } from "@/lib/appointments"
import { ROUTES } from "@/lib/constants"
import {
  BOOKING_PATHS,
  CHECK_PREPARATION,
  FUNDING_ROUTES,
  PREPARATION_STEPS,
  bookingStorageKey,
  checkName,
  testPath,
  type TestOrder,
} from "@/lib/labTests"
import { formatPrice } from "@/lib/shop"
import { cn } from "@/lib/utils"
import { labTestsService } from "@/services/labTests.service"
import { ServiceChecklist } from "../shared"

/** Changes and cancellations are handled by the bookings team, who also arrange any refund */
const bookingRequestHref = (order: TestOrder, request: string) =>
  `${ROUTES.PORTAL.NEW_MESSAGE}?team=support&topic=booking_payments&subject=${encodeURIComponent(`${request}: ${checkName(order)} (${order.reference})`)}`

export function orderRows(order: TestOrder) {
  const funding = FUNDING_ROUTES.find((route) => route.value === order.fundingRoute)
  return [
    { label: "Check", value: checkName(order) },
    { label: "Appointment", value: order.appointmentAt ? `${formatLongDate(order.appointmentAt)} · ${formatTime(order.appointmentAt)}` : "To be confirmed" },
    { label: "Location", value: order.location ?? "LifeCome clinic" },
    ...(funding ? [{ label: "Funding", value: funding.title }] : []),
    ...(order.totalPence !== null ? [{ label: order.paymentStatus === "paid" ? "Paid" : "Price", value: formatPrice(order.totalPence) }] : []),
  ]
}

// ─── Appointment booked (back from Stripe) ───────────────────────────────────

const CONFIRM_ATTEMPTS = 6
const CONFIRM_INTERVAL_MS = 2000

export function TestConfirmed({ id }: { id: string }) {
  const [order, setOrder] = useState<TestOrder | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [gaveUp, setGaveUp] = useState(false)

  // Stripe's confirmation can arrive a moment after the patient does, so this checks a few times
  useEffect(() => {
    let active = true
    let attempt = 0
    let timer: number | undefined
    const check = async () => {
      attempt += 1
      try {
        const latest = await labTestsService.confirmPayment(id)
        if (!active) return
        setOrder(latest)
        if (latest.paymentStatus === "pending" && attempt < CONFIRM_ATTEMPTS) timer = window.setTimeout(check, CONFIRM_INTERVAL_MS)
        else if (latest.paymentStatus === "pending") setGaveUp(true)
        else if (latest.paymentStatus === "paid") {
          try {
            sessionStorage.removeItem(bookingStorageKey(latest.checkType))
          } catch {
            // Storage blocked; nothing was kept
          }
        }
      } catch (cause) {
        if (active) setError(getApiErrorMessage(cause, "We couldn't check your payment."))
      }
    }
    void check()
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [id])

  if (error) {
    return (
      <PageContainer narrow className="pt-6">
        <ErrorState message={error} />
      </PageContainer>
    )
  }

  if (!order || order.paymentStatus === "pending" || order.paymentStatus === "expired" || order.paymentStatus === "unpaid") {
    const notPaid = order?.paymentStatus === "expired" || order?.paymentStatus === "unpaid"
    const retryHref = order && BOOKING_PATHS[order.checkType] ? `${BOOKING_PATHS[order.checkType]}?step=5` : ROUTES.PORTAL.TESTS
    return (
      <PageContainer narrow className="space-y-5 pt-4 sm:pt-6">
        <div role="status" className="text-center space-y-3">
          <span aria-hidden className="mx-auto w-[72px] h-[72px] rounded-full bg-blue-50 text-[#0062F5] flex items-center justify-center">
            <Clock className="w-8 h-8" />
          </span>
          <h1 className="text-2xl font-bold text-slate-900">
            {notPaid ? "Your payment wasn't completed" : gaveUp ? "We're still confirming your payment" : "Confirming your payment…"}
          </h1>
          <p className="text-sm text-slate-500">
            {notPaid
              ? "Nothing has been charged and your appointment hasn't been booked. You can try again."
              : gaveUp
                ? "This can take a few minutes. Your check will appear in My tests once the payment is confirmed."
                : "This only takes a moment."}
          </p>
        </div>
        {(notPaid || gaveUp) && (
          <Link href={notPaid ? retryHref : ROUTES.PORTAL.MY_TESTS} className={actionButtonClass("primary", "justify-center")}>
            {notPaid ? "Try again" : "Go to My tests"}
          </Link>
        )}
      </PageContainer>
    )
  }

  return (
    <PageContainer narrow className="space-y-5">
      <div role="status">
        <PageHeader title="Appointment booked" description={`Reference ${order.reference}`} />
      </div>

      <StatusChip tone="green">{order.paymentStatus === "paid" ? "Paid" : "Booked"}</StatusChip>
      <SummaryList rows={orderRows(order)} />

      <div className="space-y-3">
        <Link href={testPath(order.id, "prepare")} className={actionButtonClass("primary", "justify-center")}>
          Prepare for your test
        </Link>
        <Link href={testPath(order.id)} className={actionButtonClass("outline", "justify-center border-blue-200")}>
          Track your test
        </Link>
      </div>

      <div className="flex flex-col items-center gap-4 pt-1">
        <Link href={bookingRequestHref(order, "Change my appointment")} className="text-[15px] font-semibold text-[#0062F5] hover:underline">
          Change appointment
        </Link>
        <Link href={bookingRequestHref(order, "Cancel my appointment")} className="text-[15px] font-semibold text-[#0062F5] hover:underline">
          Cancel appointment
        </Link>
      </div>
    </PageContainer>
  )
}

// ─── Before your visit ───────────────────────────────────────────────────────

const fetchTest = (id: string) => labTestsService.getTest(id)

export function TestPreparation({ id }: { id: string }) {
  const test = useResource(id, fetchTest, "We couldn't load your test.")
  const order = test.data
  const checkNote = order ? CHECK_PREPARATION[order.checkType] : undefined

  return (
    <PageContainer narrow className="space-y-5">
      <PageHeader title="Before your visit" description="Preparation depends on the tests agreed with your clinician." />
      {test.isLoading && <LoadingCards count={2} label="Loading your test" />}
      {test.error && <ErrorState message={test.error} onRetry={test.reload} />}

      {order && (
        <>
          {order.appointmentAt && (
            <p className="text-sm sm:text-[15px] text-slate-600">
              {checkName(order)} · {formatLongDate(order.appointmentAt)} at {formatTime(order.appointmentAt)}
            </p>
          )}

          <ServiceChecklist items={PREPARATION_STEPS} label="How to prepare" />

          {checkNote && (
            <section aria-labelledby="check-preparation" className={cn("rounded-2xl border p-4 sm:p-5", TONES.blue.card)}>
              <h2 id="check-preparation" className="text-base sm:text-[17px] font-bold text-slate-900">
                {checkNote.title}
              </h2>
              <p className="mt-1.5 text-sm sm:text-[15px] text-slate-500 leading-relaxed">{checkNote.text}</p>
            </section>
          )}

          <Link href={testPath(order.id)} className={actionButtonClass("primary", "justify-center")}>
            View test status
          </Link>
        </>
      )}
    </PageContainer>
  )
}
