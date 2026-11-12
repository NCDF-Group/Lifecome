"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { CreditCard, Info, Lock, MapPin, Truck } from "lucide-react"
import { actionButtonClass } from "@/components/portal/appointments/shared"
import { CheckboxField, FIELD, FIELD_LABEL, StepLayout } from "@/components/portal/booking/shared"
import { Notice } from "@/components/portal/messages/shared"
import { ErrorState, FOCUS_RING, LoadingCards } from "@/components/portal/ui"
import { useAuth } from "@/context/AuthContext"
import { getApiErrorMessage } from "@/lib/api-client"
import { ROUTES } from "@/lib/constants"
import { addressLines, formatPrice, type Basket } from "@/lib/shop"
import { cn } from "@/lib/utils"
import { shopService } from "@/services/shop.service"
import { ProductLines, TotalsList, useBasket } from "./shared"

const CHECKOUT = ROUTES.PORTAL.SHOP_CHECKOUT
const stepPath = (step: number) => `${CHECKOUT}?step=${step}`
const TOTAL_STEPS = 3
const CONTINUE_BUTTON = actionButtonClass("primary", "justify-center")
const INVALID = "border-red-400 focus:border-red-500 focus:ring-red-100"
const STORAGE_KEY = "lifecome_shop_delivery"

// Full UK postcode, e.g. "SW1A 1AA" or "M1 1AE"
const UK_POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const formatPostcode = (value: string) => {
  const compact = value.replace(/\s+/g, "").toUpperCase()
  return compact.length > 3 ? `${compact.slice(0, -3)} ${compact.slice(-3)}` : compact
}

interface DeliveryForm {
  recipientName: string
  addressLine1: string
  addressLine2: string
  city: string
  postcode: string
  email: string
  instructions: string
}

const EMPTY_FORM: DeliveryForm = { recipientName: "", addressLine1: "", addressLine2: "", city: "", postcode: "", email: "", instructions: "" }

/**
 * What the patient has typed, kept for the browser session so it survives a trip to Stripe and back.
 * Fields they haven't touched are left out, so they keep following the account's name and email.
 */
function loadEdits(): Partial<DeliveryForm> {
  if (typeof window === "undefined") return {}
  try {
    return (JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null") as Partial<DeliveryForm> | null) ?? {}
  } catch {
    return {}
  }
}

function getErrors(form: DeliveryForm): Record<string, string | null> {
  return {
    "delivery-name": form.recipientName.trim().length >= 2 ? null : "Enter the recipient's name",
    "delivery-address": form.addressLine1.trim().length >= 3 ? null : "Enter the first line of the address",
    "delivery-city": form.city.trim().length >= 2 ? null : "Enter the town or city",
    "delivery-postcode": !form.postcode.trim()
      ? "Enter the postcode"
      : UK_POSTCODE.test(form.postcode.trim())
        ? null
        : "Enter a full UK postcode, like SW1A 1AA",
    "delivery-email": !form.email.trim() ? "Enter your email address" : EMAIL.test(form.email.trim()) ? null : "Enter an email address, like name@example.com",
  }
}
const isComplete = (form: DeliveryForm) => Object.values(getErrors(form)).every((error) => !error)

function FieldError({ id, message }: { id: string; message: string | null | undefined }) {
  if (!message) return null
  return (
    <p id={`${id}-error`} className="mb-2 text-sm font-medium text-red-600">
      {message}
    </p>
  )
}

interface StepProps {
  form: DeliveryForm
  update: (changes: Partial<DeliveryForm>) => void
  goTo: (step: number) => void
  basket: Basket
}

function DeliveryDetails({ form, update, goTo, basket }: StepProps) {
  const errors = getErrors(form)
  const [showErrors, setShowErrors] = useState(false)
  const shown = showErrors ? errors : {}
  const fieldProps = (id: string) => ({ id, "aria-invalid": Boolean(shown[id]), "aria-describedby": shown[id] ? `${id}-error` : undefined })

  const handleContinue = () => {
    const firstInvalid = Object.keys(errors).find((key) => errors[key])
    if (firstInvalid) {
      setShowErrors(true)
      document.getElementById(firstInvalid)?.focus()
      return
    }
    update({ postcode: formatPostcode(form.postcode) })
    goTo(2)
  }

  const input = (id: string, label: string, field: keyof DeliveryForm, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={id} className={FIELD_LABEL}>
        {label}
      </label>
      <FieldError id={id} message={shown[id]} />
      <input
        {...fieldProps(id)}
        type="text"
        {...props}
        value={form[field]}
        onChange={(event) => update({ [field]: event.target.value })}
        className={cn(FIELD, "min-h-[52px]", shown[id] && INVALID)}
      />
    </div>
  )

  return (
    <StepLayout step={1} totalSteps={TOTAL_STEPS} backHref={ROUTES.PORTAL.SHOP_BASKET} title="Where should we deliver?" description="We deliver to UK addresses.">
      {input("delivery-name", "Recipient name", "recipientName", { autoComplete: "name", maxLength: 100 })}
      {input("delivery-address", "Address line", "addressLine1", { autoComplete: "address-line1", maxLength: 200 })}
      <div>
        <label htmlFor="delivery-address-2" className={FIELD_LABEL}>
          Address line 2 <span className="font-normal text-slate-500">(optional)</span>
        </label>
        <input
          id="delivery-address-2"
          type="text"
          autoComplete="address-line2"
          maxLength={200}
          value={form.addressLine2}
          onChange={(event) => update({ addressLine2: event.target.value })}
          className={cn(FIELD, "min-h-[52px]")}
        />
      </div>
      {input("delivery-city", "Town or city", "city", { autoComplete: "address-level2", maxLength: 100 })}
      {input("delivery-postcode", "Postcode", "postcode", {
        autoComplete: "postal-code",
        autoCapitalize: "characters",
        maxLength: 10,
        onBlur: () => form.postcode.trim() && update({ postcode: formatPostcode(form.postcode) }),
      })}
      {input("delivery-email", "Email", "email", { type: "email", autoComplete: "email", inputMode: "email", maxLength: 200 })}

      <fieldset>
        <legend className={FIELD_LABEL}>Delivery option</legend>
        <div className="flex items-center gap-3 rounded-xl border border-[#0062F5] bg-blue-50/50 px-4 py-3.5">
          <Truck className="w-5 h-5 text-[#0062F5] shrink-0" aria-hidden />
          <span className="flex-1 text-[15px] font-semibold text-slate-900">Standard delivery</span>
          <span className="text-[15px] font-semibold text-slate-900">{basket.deliveryPence === 0 ? "Free" : formatPrice(basket.deliveryPence)}</span>
        </div>
      </fieldset>

      <div>
        <label htmlFor="delivery-instructions" className={FIELD_LABEL}>
          Delivery instructions <span className="font-normal text-slate-500">(optional)</span>
        </label>
        <textarea
          id="delivery-instructions"
          rows={3}
          maxLength={300}
          value={form.instructions}
          onChange={(event) => update({ instructions: event.target.value })}
          placeholder="For example, leave with a neighbour"
          className={cn(FIELD, "py-3 resize-y min-h-[96px] placeholder:text-slate-400")}
        />
      </div>

      <button type="button" onClick={handleContinue} className={CONTINUE_BUTTON}>
        Continue to payment
      </button>
    </StepLayout>
  )
}

function PaymentMethod({ goTo, basket }: StepProps) {
  return (
    <StepLayout
      step={2}
      totalSteps={TOTAL_STEPS}
      backHref={stepPath(1)}
      onBack={() => goTo(1)}
      title="Your payment method"
      description="You'll pay on Stripe's secure page after reviewing your order."
    >
      <div className="flex items-start gap-3 rounded-xl border border-[#0062F5] bg-blue-50/50 px-4 py-4">
        <CreditCard className="w-5 h-5 mt-0.5 text-[#0062F5] shrink-0" aria-hidden />
        <div>
          <p className="text-[15px] font-semibold text-slate-900">Card, Apple Pay or Google Pay</p>
          <p className="text-sm text-slate-500">Paid securely through Stripe</p>
        </div>
      </div>

      <Notice icon={Lock}>Your card details are entered on Stripe&rsquo;s page. LifeCome never sees or stores them.</Notice>

      <TotalsList subtotalPence={basket.subtotalPence} deliveryPence={basket.deliveryPence} totalPence={basket.totalPence} />

      <div className="space-y-3">
        <button type="button" onClick={() => goTo(3)} className={CONTINUE_BUTTON}>
          Review order
        </button>
        <button type="button" onClick={() => goTo(1)} className={actionButtonClass("outline", "justify-center border-blue-200")}>
          Back to delivery
        </button>
      </div>
    </StepLayout>
  )
}

function ReviewOrder({ form, goTo, basket }: StepProps) {
  const paymentCancelled = useSearchParams().get("payment") === "cancelled"
  const [agreed, setAgreed] = useState(false)
  const [showAgreeError, setShowAgreeError] = useState(false)
  const [isPaying, setIsPaying] = useState(false)
  const [payError, setPayError] = useState<string | null>(null)

  const handlePay = async () => {
    if (!agreed) {
      setShowAgreeError(true)
      document.getElementById("review-terms")?.focus()
      return
    }
    setPayError(null)
    setIsPaying(true)
    try {
      const { checkoutUrl } = await shopService.checkout({
        shippingAddress: {
          recipientName: form.recipientName.trim(),
          addressLine1: form.addressLine1.trim(),
          ...(form.addressLine2.trim() && { addressLine2: form.addressLine2.trim() }),
          city: form.city.trim(),
          postcode: formatPostcode(form.postcode),
          ...(form.instructions.trim() && { deliveryInstructions: form.instructions.trim() }),
        },
        contactEmail: form.email.trim(),
        acceptTerms: true,
      })
      window.location.assign(checkoutUrl)
    } catch (cause) {
      setPayError(getApiErrorMessage(cause, "We couldn't open the payment page. Please try again."))
      setIsPaying(false)
    }
  }

  const editLink = (step: number, label: string) => (
    <button type="button" onClick={() => goTo(step)} className={cn("text-sm font-semibold text-[#0062F5] hover:underline cursor-pointer", FOCUS_RING)} aria-label={label}>
      Edit
    </button>
  )

  return (
    <StepLayout
      step={3}
      totalSteps={TOTAL_STEPS}
      backHref={stepPath(2)}
      onBack={() => goTo(2)}
      title="Review your order"
      description="Check everything before you pay."
    >
      {paymentCancelled && <Notice icon={Info}>Your payment wasn&rsquo;t completed, so nothing has been charged. You can try again.</Notice>}

      <ProductLines
        items={basket.items.map((item) => ({
          key: item.productId,
          name: item.name,
          imageUrl: item.imageUrl,
          quantity: item.quantity,
          totalPence: item.pricePence * item.quantity,
        }))}
      />

      <section aria-labelledby="review-delivery" className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 id="review-delivery" className="flex items-center gap-2 text-base font-bold text-slate-900">
            <MapPin className="w-4 h-4 text-[#0062F5]" aria-hidden /> Delivery address
          </h2>
          {editLink(1, "Edit delivery address")}
        </div>
        <address className="mt-2 not-italic text-sm text-slate-600 leading-relaxed">
          {addressLines({ ...form, addressLine2: form.addressLine2 || undefined, postcode: formatPostcode(form.postcode) }).map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </address>
        <p className="mt-2 text-sm text-slate-500">Standard delivery · receipt to {form.email.trim()}</p>
      </section>

      <section aria-labelledby="review-payment" className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 id="review-payment" className="flex items-center gap-2 text-base font-bold text-slate-900">
            <CreditCard className="w-4 h-4 text-[#0062F5]" aria-hidden /> Payment
          </h2>
          {editLink(2, "Edit payment method")}
        </div>
        <p className="mt-2 text-sm text-slate-600">Card, Apple Pay or Google Pay, through Stripe</p>
      </section>

      <TotalsList subtotalPence={basket.subtotalPence} deliveryPence={basket.deliveryPence} totalPence={basket.totalPence} />

      <div>
        {showAgreeError && !agreed && (
          <p id="review-terms-error" className="mb-2 text-sm font-medium text-red-600">
            Agree to the shop terms to place your order
          </p>
        )}
        <span id="review-terms" tabIndex={-1} className="block focus:outline-none">
          <CheckboxField checked={agreed} onChange={setAgreed}>
            I agree to the{" "}
            <Link href="/terms" target="_blank" className="font-semibold text-[#0062F5] underline underline-offset-2">
              shop terms
            </Link>
            .
          </CheckboxField>
        </span>
      </div>

      {payError && <ErrorState message={payError} />}

      <button type="button" onClick={handlePay} disabled={isPaying} className={CONTINUE_BUTTON}>
        <Lock className="w-5 h-5" aria-hidden />
        {isPaying ? "Opening secure payment…" : `Pay ${formatPrice(basket.totalPence)} and place order`}
      </button>
    </StepLayout>
  )
}

const STEPS = [DeliveryDetails, PaymentMethod, ReviewOrder]

export function ShopCheckout() {
  const { user } = useAuth()
  const { basket, error, reload } = useBasket()
  const requestedStep = Number(useSearchParams().get("step")) || 1
  const [edits, setEdits] = useState<Partial<DeliveryForm>>(loadEdits)
  const form: DeliveryForm = {
    ...EMPTY_FORM,
    recipientName: user?.name && !user.name.includes("@") ? user.name : "",
    email: user?.email ?? "",
    ...edits,
  }

  const update = (changes: Partial<DeliveryForm>) =>
    setEdits((current) => {
      const next = { ...current, ...changes }
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      return next
    })
  const goTo = (step: number) => {
    window.history.pushState(null, "", stepPath(step))
    window.scrollTo(0, 0)
  }

  const step = Math.max(1, Math.min(requestedStep, isComplete(form) ? TOTAL_STEPS : 1))
  useEffect(() => {
    if (requestedStep !== step) window.history.replaceState(null, "", stepPath(step))
  }, [requestedStep, step])

  if (error && !basket) return <div className="p-4"><ErrorState message={error} onRetry={reload} /></div>
  if (!basket) return <div className="p-4"><LoadingCards count={3} label="Loading checkout" /></div>

  if (basket.items.length === 0 || basket.items.some((item) => !item.available)) {
    return (
      <div className="max-w-xl mx-auto p-4 space-y-4">
        <Notice icon={Info}>
          {basket.items.length === 0 ? "Your basket is empty." : "Some items in your basket aren't available in that quantity."}
        </Notice>
        <Link href={basket.items.length === 0 ? ROUTES.PORTAL.SHOP : ROUTES.PORTAL.SHOP_BASKET} className={CONTINUE_BUTTON + " justify-center"}>
          {basket.items.length === 0 ? "Browse the shop" : "Review your basket"}
        </Link>
      </div>
    )
  }

  const Step = STEPS[step - 1]
  return <Step form={form} update={update} goTo={goTo} basket={basket} />
}
