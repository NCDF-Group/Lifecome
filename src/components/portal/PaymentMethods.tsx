"use client"

import React, { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { CircleCheckBig, CreditCard, Info } from "lucide-react"
import { Notice } from "@/components/portal/messages/shared"
import { EmptyState, ErrorState, LoadingCards, PageContainer, PageHeader } from "@/components/portal/ui"
import { useResource } from "@/hooks/useResource"
import { getApiErrorMessage } from "@/lib/api-client"
import { ROUTES } from "@/lib/constants"
import { cn } from "@/lib/utils"
import { paymentMethodsService, type SavedCard } from "@/services/paymentMethods.service"

const BRANDS: Record<string, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  discover: "Discover",
  diners: "Diners Club",
  jcb: "JCB",
  unionpay: "UnionPay",
}

const brandName = (brand: string) => BRANDS[brand] ?? "Card"
const expiry = (card: SavedCard) => `${String(card.expMonth).padStart(2, "0")}/${String(card.expYear).slice(-2)}`

/** A card stops working at the end of its expiry month */
function isExpired(card: SavedCard, now: Date) {
  return card.expYear < now.getFullYear() || (card.expYear === now.getFullYear() && card.expMonth < now.getMonth() + 1)
}

const OUTLINE_BUTTON =
  "flex items-center justify-center w-full min-h-[52px] rounded-xl border border-blue-200 bg-white hover:bg-blue-50/50 text-base font-semibold text-[#0062F5] transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0062F5] focus-visible:ring-offset-2"
const TEXT_BUTTON =
  "rounded-lg px-2 py-1 text-sm font-semibold hover:underline disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0062F5]"

const fetchCards = () => paymentMethodsService.list()

function CardRow({ card, onRemoved }: { card: SavedCard; onRemoved: () => void }) {
  const [isConfirming, setIsConfirming] = useState(false)
  const [isRemoving, setIsRemoving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const expired = isExpired(card, new Date())

  const remove = async () => {
    setError(null)
    setIsRemoving(true)
    try {
      await paymentMethodsService.remove(card.id)
      onRemoved()
    } catch (cause) {
      setError(getApiErrorMessage(cause, "We couldn't remove this card. Please try again."))
      setIsRemoving(false)
    }
  }

  return (
    <li className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[15px] sm:text-base font-bold text-slate-900">
            {brandName(card.brand)} <span aria-label={`ending in ${card.last4}`}>•••• {card.last4}</span>
          </p>
          <p className={cn("mt-1 text-sm", expired ? "font-semibold text-red-600" : "text-slate-500")}>
            {expired ? `Expired ${expiry(card)}` : `Expires ${expiry(card)}`}
          </p>
        </div>
        {!isConfirming && (
          <button type="button" onClick={() => setIsConfirming(true)} className={cn(TEXT_BUTTON, "text-[#0062F5]")}>
            Remove
          </button>
        )}
      </div>

      {isConfirming && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
          <p className="text-sm text-slate-700">Remove this card?</p>
          <div className="flex gap-1">
            <button type="button" onClick={() => setIsConfirming(false)} disabled={isRemoving} className={cn(TEXT_BUTTON, "text-slate-600")}>
              Keep
            </button>
            <button type="button" onClick={remove} disabled={isRemoving} className={cn(TEXT_BUTTON, "text-red-600")}>
              {isRemoving ? "Removing…" : "Remove card"}
            </button>
          </div>
        </div>
      )}
      {error && <div className="mt-3"><ErrorState message={error} /></div>}
    </li>
  )
}

/** `setup` is Stripe's session id when the patient comes back from adding a card, or "cancelled". */
export function PaymentMethods({ setup }: { setup?: string }) {
  const router = useRouter()
  const cards = useResource("payment-methods", fetchCards, "We couldn't load your saved cards.")
  const [isOpening, setIsOpening] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [savedNotice, setSavedNotice] = useState(false)
  const [isConfirming, setIsConfirming] = useState(Boolean(setup?.startsWith("cs_")))
  const confirmedRef = useRef(false)
  const { reload } = cards

  // Back from Stripe: finish saving the card once, then drop the session id from the address
  useEffect(() => {
    if (!setup?.startsWith("cs_") || confirmedRef.current) return
    confirmedRef.current = true
    paymentMethodsService
      .confirmSetup(setup)
      .then(
        () => setSavedNotice(true),
        (cause) => setActionError(getApiErrorMessage(cause, "We couldn't save your card. Please try again."))
      )
      .finally(() => {
        setIsConfirming(false)
        reload()
        router.replace(ROUTES.PORTAL.PAYMENT_METHODS, { scroll: false })
      })
  }, [setup, reload, router])

  const addCard = async () => {
    setActionError(null)
    setSavedNotice(false)
    setIsOpening(true)
    try {
      window.location.assign(await paymentMethodsService.startSetup())
    } catch (cause) {
      setActionError(getApiErrorMessage(cause, "We couldn't open the page to add a card. Please try again."))
      setIsOpening(false)
    }
  }

  const list = cards.data ?? []

  return (
    <PageContainer narrow className="space-y-5">
      <PageHeader title="Payment methods" description="Save a card to pay for self-pay services more quickly." />

      {savedNotice && (
        <div role="status" className="flex items-start gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-800">
          <CircleCheckBig className="w-5 h-5 shrink-0 text-emerald-600" aria-hidden />
          <span>Your card has been saved.</span>
        </div>
      )}
      {setup === "cancelled" && !savedNotice && <Notice icon={Info}>No card was added.</Notice>}
      {actionError && <ErrorState message={actionError} />}

      {isConfirming || cards.isLoading ? (
        <LoadingCards count={1} label={isConfirming ? "Saving your card" : "Loading your saved cards"} />
      ) : cards.error ? (
        <ErrorState message={cards.error} onRetry={cards.reload} />
      ) : list.length === 0 ? (
        <EmptyState icon={CreditCard} title="No saved cards" description="Add a card now, or save one when you pay for a service." />
      ) : (
        <ul className="space-y-3" aria-label="Saved cards">
          {list.map((card) => (
            <CardRow key={card.id} card={card} onRemoved={cards.reload} />
          ))}
        </ul>
      )}

      <button type="button" onClick={addCard} disabled={isOpening || isConfirming} className={OUTLINE_BUTTON}>
        {isOpening ? "Opening secure page…" : "Add a card"}
      </button>

      <Notice icon={Info}>
        Cards are saved and charged by Stripe, our secure payment provider. LifeCome never sees or stores your full card number. You can
        choose a saved card when you pay.
      </Notice>
    </PageContainer>
  )
}
