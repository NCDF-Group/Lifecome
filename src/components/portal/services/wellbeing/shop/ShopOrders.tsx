"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { AlertTriangle, Camera, Check, Clock, FileText, Info, MapPin, MessageSquareText, Package, RotateCcw, ShoppingBag, Truck, X } from "lucide-react"
import { SummaryList, actionButtonClass } from "@/components/portal/appointments/shared"
import { CheckboxField, FIELD, FIELD_LABEL, SelectField } from "@/components/portal/booking/shared"
import { Notice } from "@/components/portal/messages/shared"
import { PRIMARY_BUTTON } from "@/components/portal/styles"
import { EmptyState, ErrorState, FOCUS_RING, LoadingCards, PageContainer, PageHeader, StatusChip } from "@/components/portal/ui"
import { useAuth } from "@/context/AuthContext"
import { useResource } from "@/hooks/useResource"
import { getApiErrorMessage } from "@/lib/api-client"
import { ROUTES } from "@/lib/constants"
import {
  ORDER_STATUS_LABELS,
  RETURN_REASONS,
  RETURN_STATUS_LABELS,
  addressLines,
  canReturn,
  formatOrderDate,
  formatPrice,
  isInProgress,
  itemCountLabel,
  productImage,
  type ReturnReason,
  type ShopOrder,
} from "@/lib/shop"
import { cn } from "@/lib/utils"
import { shopService } from "@/services/shop.service"
import { ServiceRow } from "../../shared"
import { OrderStatusChip, ProductImage, ProductLines, QuantityStepper, SHOP_SUPPORT_HREF, TotalsList, orderHref, orderLines, tintFor } from "./shared"

const fetchOrders = () => shopService.getOrders()
const fetchOrder = (id: string) => shopService.getOrder(id)

function OrderLoadState({ resource, label }: { resource: { isLoading: boolean; error: string | null; reload: () => void }; label: string }) {
  return (
    <PageContainer className="space-y-4">
      {resource.isLoading && <LoadingCards count={3} label={label} />}
      {resource.error && <ErrorState message={resource.error} onRetry={resource.reload} />}
    </PageContainer>
  )
}

function SuccessMark() {
  return (
    <span aria-hidden className="mx-auto w-[88px] h-[88px] rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center">
      <Check className="w-10 h-10" strokeWidth={2.25} />
    </span>
  )
}

function AddressCard({ order }: { order: ShopOrder }) {
  if (!order.shippingAddress) return null
  return (
    <section aria-labelledby="order-address" className="rounded-2xl border border-[#DCE8FB] bg-[#F0F6FF] p-4 flex gap-3">
      <MapPin className="w-5 h-5 mt-0.5 text-[#0062F5] shrink-0" aria-hidden />
      <div>
        <h2 id="order-address" className="text-[15px] font-bold text-slate-900">
          Delivery address
        </h2>
        <address className="mt-1 not-italic text-sm text-slate-600 leading-relaxed">
          {addressLines(order.shippingAddress).map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </address>
      </div>
    </section>
  )
}

// ─── Order confirmed (back from Stripe) ──────────────────────────────────────

const CONFIRM_ATTEMPTS = 6
const CONFIRM_INTERVAL_MS = 2000

export function OrderConfirmed({ id }: { id: string }) {
  const { user } = useAuth()
  const [order, setOrder] = useState<ShopOrder | null>(null)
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
        const latest = await shopService.confirmPayment(id)
        if (!active) return
        setOrder(latest)
        if (latest.paymentStatus === "pending" && attempt < CONFIRM_ATTEMPTS) timer = window.setTimeout(check, CONFIRM_INTERVAL_MS)
        else if (latest.paymentStatus === "pending") setGaveUp(true)
        else if (latest.paymentStatus === "paid") sessionStorage.removeItem("lifecome_shop_delivery")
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

  const firstName = user?.name && !user.name.includes("@") ? user.name.split(" ")[0] : null
  const paid = order && order.paymentStatus !== "pending" && order.paymentStatus !== "expired"

  if (error) return <PageContainer className="pt-6"><ErrorState message={error} /></PageContainer>

  if (!paid) {
    const expired = order?.paymentStatus === "expired"
    return (
      <PageContainer className="space-y-5 pt-4 sm:pt-6">
        <div role="status" className="text-center space-y-3">
          <span aria-hidden className="mx-auto w-[72px] h-[72px] rounded-full bg-blue-50 text-[#0062F5] flex items-center justify-center">
            <Clock className="w-8 h-8" />
          </span>
          <h1 className="text-2xl font-bold text-slate-900">
            {expired ? "Your payment wasn't completed" : gaveUp ? "We're still confirming your payment" : "Confirming your payment…"}
          </h1>
          <p className="text-sm text-slate-500">
            {expired
              ? "Nothing has been charged. Your basket is still saved if you'd like to try again."
              : gaveUp
                ? "This can take a few minutes. Your order will appear in My orders once the payment is confirmed."
                : "This only takes a moment."}
          </p>
        </div>
        {(expired || gaveUp) && (
          <Link href={expired ? ROUTES.PORTAL.SHOP_BASKET : ROUTES.PORTAL.SHOP_ORDERS} className={cn(PRIMARY_BUTTON, "flex items-center justify-center px-4")}>
            {expired ? "Back to your basket" : "Go to My orders"}
          </Link>
        )}
      </PageContainer>
    )
  }

  return (
    <PageContainer className="space-y-6 pt-4 sm:pt-6">
      <SuccessMark />
      <div role="status">
        <h1 className="text-[28px] sm:text-[32px] font-bold text-slate-900 tracking-tight leading-tight">
          {firstName ? `Thank you, ${firstName}` : "Thank you"}
        </h1>
        <p className="mt-2 text-sm sm:text-[15px] text-slate-500 leading-relaxed">
          Your order is confirmed and your payment has been taken.{order.contactEmail ? ` We've sent a receipt to ${order.contactEmail}.` : ""}
        </p>
      </div>
      {order.items.length > 0 && (
        <section aria-labelledby="confirmed-products">
          <h2 id="confirmed-products" className="text-base font-bold text-slate-900">
            Your items
          </h2>
          <ProductLines items={orderLines(order)} />
        </section>
      )}
      <SummaryList
        rows={[
          { label: "Order", value: order.orderNumber },
          { label: "Total paid", value: formatPrice(order.totalPence) },
          { label: "Delivery", value: "Standard delivery" },
          { label: "Status", value: ORDER_STATUS_LABELS[order.status] },
        ]}
      />
      <div className="space-y-3">
        <Link href={orderHref(order.id)} className={cn(PRIMARY_BUTTON, "flex items-center justify-center px-4")}>
          View your order
        </Link>
        <Link href={ROUTES.PORTAL.SHOP} className={actionButtonClass("outline", "justify-center border-blue-200")}>
          Continue shopping
        </Link>
      </div>
    </PageContainer>
  )
}

// ─── My orders ───────────────────────────────────────────────────────────────

const TABS = [
  { id: "all", label: "All" },
  { id: "progress", label: "In progress" },
  { id: "completed", label: "Completed" },
] as const
type Tab = (typeof TABS)[number]["id"]

export function MyOrders() {
  const orders = useResource("orders", fetchOrders, "We couldn't load your orders.")
  const [tab, setTab] = useState<Tab>("all")
  const shown = (orders.data ?? []).filter((order) => (tab === "all" ? true : tab === "progress" ? isInProgress(order) : !isInProgress(order)))

  return (
    <PageContainer className="space-y-5">
      <PageHeader title="My orders" description="Track your deliveries and manage returns." />

      <div role="tablist" aria-label="Orders" className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
        {TABS.map((option) => (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={tab === option.id}
            onClick={() => setTab(option.id)}
            className={cn(
              "rounded-lg py-2 text-sm font-semibold transition-colors cursor-pointer",
              tab === option.id ? "bg-[#0062F5] text-white shadow-sm" : "text-slate-600 hover:text-slate-900",
              FOCUS_RING
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      {orders.isLoading && <LoadingCards count={2} label="Loading your orders" />}
      {orders.error && <ErrorState message={orders.error} onRetry={orders.reload} />}

      {orders.data && shown.length === 0 && (
        <EmptyState
          icon={ShoppingBag}
          title={orders.data.length === 0 ? "No orders yet" : "No orders here"}
          description={orders.data.length === 0 ? "Orders you place in the Wellbeing Shop appear here." : "Orders you place will move here as they progress."}
        />
      )}

      {shown.length > 0 && (
        <ul className="space-y-2.5">
          {shown.map((order) => (
            <li key={order.id}>
              <Link
                href={orderHref(order.id)}
                className={cn("flex items-start gap-3.5 rounded-2xl border border-[#DCE8FB] bg-[#F0F6FF] p-4 hover:shadow-sm transition-shadow", FOCUS_RING)}
              >
                <span aria-hidden className="relative shrink-0">
                  <ProductImage
                    src={order.items[0]?.imageUrl ?? null}
                    name={order.items[0]?.productName ?? ""}
                    decorative
                    className="w-14 h-14 rounded-xl bg-white"
                  />
                  {order.items.length > 1 && (
                    <span className="absolute -bottom-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-[#0062F5] text-white text-[11px] font-bold flex items-center justify-center ring-2 ring-[#F0F6FF]">
                      +{order.items.length - 1}
                    </span>
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-start justify-between gap-2">
                    <span className="text-[15px] font-bold text-slate-900">{order.orderNumber}</span>
                    <OrderStatusChip order={order} />
                  </span>
                  <span className="mt-0.5 block text-sm text-slate-500">
                    {[formatOrderDate(order.paidAt ?? order.createdAt), itemCountLabel(order.items.reduce((sum, item) => sum + item.quantity, 0)), formatPrice(order.totalPence)]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <ServiceRow
        size="lg"
        item={{ title: "Visit the Wellbeing Shop", description: "Browse supplements and everyday essentials", href: ROUTES.PORTAL.SHOP, icon: ShoppingBag, tone: "blue" }}
      />
    </PageContainer>
  )
}

// ─── Order details ───────────────────────────────────────────────────────────

const STATUS_NOTES: Record<ShopOrder["status"], string> = {
  pending: "Waiting for your payment to be confirmed.",
  processing: "We're preparing your order for dispatch.",
  dispatched: "Your order is on its way.",
  delivered: "Your order has been delivered.",
  cancelled: "This order was cancelled.",
}

export function OrderDetail({ id }: { id: string }) {
  const order = useResource(id, fetchOrder, "We couldn't load this order.")
  const data = order.data
  if (!data) return <OrderLoadState resource={order} label="Loading your order" />

  const refundNote =
    data.paymentStatus === "refunded"
      ? `${formatPrice(data.refundedPence)} has been refunded to your card.`
      : data.paymentStatus === "partially_refunded"
        ? `${formatPrice(data.refundedPence)} of this order has been refunded to your card.`
        : null

  return (
    <PageContainer className="space-y-5">
      <PageHeader title="Order details" description={`Reference ${data.orderNumber}`} />

      <section aria-label="Order status" className="rounded-2xl border border-[#DDF2E4] bg-[#F1F9F4] p-4 flex items-start gap-3">
        <span aria-hidden className="w-10 h-10 rounded-full bg-white text-emerald-700 flex items-center justify-center shrink-0">
          <Package className="w-5 h-5" />
        </span>
        <div>
          <p className="text-[15px] font-bold text-slate-900">{ORDER_STATUS_LABELS[data.status]}</p>
          <p className="text-sm text-slate-500">{refundNote ?? STATUS_NOTES[data.status]}</p>
        </div>
      </section>

      <section aria-labelledby="order-products" className="space-y-1">
        <h2 id="order-products" className="text-base font-bold text-slate-900">
          Products
        </h2>
        <ProductLines items={orderLines(data)} />
      </section>

      <TotalsList subtotalPence={data.subtotalPence} deliveryPence={data.deliveryPence} totalPence={data.totalPence} />
      <AddressCard order={data} />

      {data.returns.length > 0 && (
        <section aria-labelledby="order-returns" className="space-y-2">
          <h2 id="order-returns" className="text-base font-bold text-slate-900">
            Returns
          </h2>
          <ul className="space-y-2">
            {data.returns.map((request) => (
              <li key={request.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3">
                <span className="text-sm text-slate-700">
                  <span className="font-semibold text-slate-900">{request.reference}</span> ·{" "}
                  {request.items.map((item) => `${item.productName} × ${item.quantity}`).join(", ")}
                </span>
                <StatusChip tone={request.status === "rejected" ? "grey" : request.status === "refunded" ? "green" : "amber"}>
                  {RETURN_STATUS_LABELS[request.status]}
                </StatusChip>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="space-y-2.5">
        {data.status !== "cancelled" && (
          <Link href={`${orderHref(data.id)}/tracking`} className={actionButtonClass("primary")}>
            <Truck className="w-5 h-5" aria-hidden />
            <span className="flex-1">Track order</span>
          </Link>
        )}
        {data.receiptUrl && (
          <a href={data.receiptUrl} target="_blank" rel="noopener noreferrer" className={actionButtonClass("soft")}>
            <FileText className="w-5 h-5 text-[#0062F5]" aria-hidden />
            <span className="flex-1">View receipt</span>
            <span className="sr-only">(opens Stripe in a new tab)</span>
          </a>
        )}
        {canReturn(data) && (
          <Link href={`${orderHref(data.id)}/return`} className={actionButtonClass("soft")}>
            <RotateCcw className="w-5 h-5 text-[#0062F5]" aria-hidden />
            <span className="flex-1">Request a return</span>
          </Link>
        )}
        <Link href={SHOP_SUPPORT_HREF} className={actionButtonClass("soft")}>
          <MessageSquareText className="w-5 h-5 text-[#0062F5]" aria-hidden />
          <span className="flex-1">Contact shop support</span>
        </Link>
      </div>
    </PageContainer>
  )
}

// ─── Order tracking ──────────────────────────────────────────────────────────

type StageState = "done" | "current" | "upcoming"

export function OrderTracking({ id }: { id: string }) {
  const order = useResource(id, fetchOrder, "We couldn't load this order.")
  const data = order.data
  if (!data) return <OrderLoadState resource={order} label="Loading your order" />

  const reached = { processing: 1, dispatched: 2, delivered: 3 }[data.status as "processing" | "dispatched" | "delivered"] ?? 0
  const stages = [
    { title: "Order confirmed", date: data.paidAt },
    { title: "Preparing", date: null },
    { title: "Dispatched", date: data.dispatchedAt },
    { title: "Delivered", date: data.deliveredAt },
  ].map((stage, index) => ({
    ...stage,
    state: (index < reached || (index === reached && data.status === "delivered") ? "done" : index === reached ? "current" : "upcoming") as StageState,
  }))

  return (
    <PageContainer className="space-y-5">
      <PageHeader title="Order tracking" description={`Reference ${data.orderNumber}`} />

      <ol aria-label="Delivery progress" className="space-y-2.5">
        {stages.map((stage) => (
          <li
            key={stage.title}
            className={cn(
              "flex items-center gap-3 rounded-2xl border px-4 py-3",
              stage.state === "current" ? "border-[#0062F5] bg-blue-50/60" : "border-slate-200 bg-white"
            )}
          >
            <span
              aria-hidden
              className={cn(
                "w-7 h-7 rounded-full flex items-center justify-center shrink-0",
                stage.state === "done" && "bg-emerald-600 text-white",
                stage.state === "current" && "bg-[#0062F5] text-white",
                stage.state === "upcoming" && "border-2 border-slate-300"
              )}
            >
              {stage.state === "done" && <Check className="w-4 h-4" />}
              {stage.state === "current" && <Truck className="w-3.5 h-3.5" />}
            </span>
            <span>
              <span className="block text-[15px] font-semibold text-slate-900">{stage.title}</span>
              <span className="block text-xs text-slate-500">
                {stage.state === "upcoming" ? "Pending" : (formatOrderDate(stage.date) ?? (stage.state === "current" ? "In progress" : "Done"))}
              </span>
              <span className="sr-only">{stage.state === "done" ? ", complete" : stage.state === "current" ? ", in progress" : ", not started"}</span>
            </span>
          </li>
        ))}
      </ol>

      {data.items.length > 0 && (
        <section aria-labelledby="tracking-products">
          <h2 id="tracking-products" className="text-base font-bold text-slate-900">
            In this delivery
          </h2>
          <ProductLines items={orderLines(data, false)} />
        </section>
      )}

      <AddressCard order={data} />

      <section aria-labelledby="tracking-details" className="rounded-2xl border border-[#DCE8FB] bg-[#F0F6FF] p-4 flex gap-3">
        <Package className="w-5 h-5 mt-0.5 text-[#0062F5] shrink-0" aria-hidden />
        <div>
          <h2 id="tracking-details" className="text-[15px] font-bold text-slate-900">
            Tracking details
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {data.trackingNumber
              ? `${data.trackingCarrier ? `${data.trackingCarrier} · ` : ""}${data.trackingNumber}`
              : "Tracking details appear here once your order is dispatched."}
          </p>
        </div>
      </section>

      <div className="space-y-3">
        <Link href={orderHref(data.id)} className={cn(PRIMARY_BUTTON, "flex items-center justify-center px-4")}>
          View order
        </Link>
        <Link href={SHOP_SUPPORT_HREF} className={actionButtonClass("outline", "justify-center border-blue-200")}>
          Contact shop support
        </Link>
      </div>
    </PageContainer>
  )
}

// ─── Request a return ────────────────────────────────────────────────────────

const MAX_PHOTO_BYTES = 512 * 1024
const MAX_PHOTO_EDGE = 1600
const DETAILS_MAX_LENGTH = 1000

/** Shrinks a photo in the browser so it fits the 512 KB the API accepts */
async function preparePhoto(file: File): Promise<{ contentType: "image/jpeg"; data: string; preview: string }> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_PHOTO_EDGE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  for (const quality of [0.85, 0.7, 0.55, 0.4]) {
    const dataUrl = canvas.toDataURL("image/jpeg", quality)
    const data = dataUrl.slice(dataUrl.indexOf(",") + 1)
    if ((data.length * 3) / 4 <= MAX_PHOTO_BYTES) return { contentType: "image/jpeg", data, preview: dataUrl }
  }
  throw new Error("That photo is too large. Try a smaller one.")
}

export function RequestReturn({ id }: { id: string }) {
  const router = useRouter()
  const order = useResource(id, fetchOrder, "We couldn't load this order.")
  const [selected, setSelected] = useState<Record<string, number>>({})
  const [reason, setReason] = useState<ReturnReason>(RETURN_REASONS[0].value)
  const [details, setDetails] = useState("")
  const [photo, setPhoto] = useState<Awaited<ReturnType<typeof preparePhoto>> | null>(null)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [agreed, setAgreed] = useState(false)
  const [showErrors, setShowErrors] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)
  const data = order.data
  if (!data) return <OrderLoadState resource={order} label="Loading your order" />

  // What is still returnable, after earlier requests that weren't turned down
  const returned = new Map<string, number>()
  for (const request of data.returns) {
    if (request.status === "rejected") continue
    for (const item of request.items) returned.set(item.orderItemId, (returned.get(item.orderItemId) ?? 0) + item.quantity)
  }
  const returnable = data.items.map((item) => ({ ...item, remaining: item.quantity - (returned.get(item.id) ?? 0) })).filter((item) => item.remaining > 0)
  const chosen = Object.entries(selected).filter(([, quantity]) => quantity > 0)

  if (!canReturn(data) || returnable.length === 0) {
    return (
      <PageContainer className="space-y-4">
        <PageHeader title="Request a return" description={`Order ${data.orderNumber}`} />
        <Notice icon={Info}>
          {canReturn(data) ? "Every item from this order is already in a return request." : "Items can be returned once your order has been dispatched."}
        </Notice>
        <Link href={orderHref(data.id)} className={cn(PRIMARY_BUTTON, "flex items-center justify-center px-4")}>
          Back to order
        </Link>
      </PageContainer>
    )
  }

  const choosePhoto = async (file: File | undefined) => {
    setPhotoError(null)
    if (!file) return
    if (!file.type.startsWith("image/")) {
      setPhotoError("Choose a photo, such as a JPG or PNG.")
      return
    }
    try {
      setPhoto(await preparePhoto(file))
    } catch (cause) {
      setPhotoError(cause instanceof Error ? cause.message : "We couldn't use that photo.")
    }
  }

  const handleSend = async () => {
    if (chosen.length === 0 || !agreed) {
      setShowErrors(true)
      document.getElementById(chosen.length === 0 ? "return-items" : "return-terms")?.focus()
      return
    }
    setSendError(null)
    setIsSending(true)
    try {
      const request = await shopService.requestReturn(data.id, {
        items: chosen.map(([orderItemId, quantity]) => ({ orderItemId, quantity })),
        reason,
        ...(details.trim() && { details: details.trim() }),
        ...(photo && { photo: { contentType: photo.contentType, data: photo.data } }),
        acceptTerms: true,
      })
      router.replace(`${orderHref(data.id)}/return/sent?return=${encodeURIComponent(request.id)}`)
    } catch (cause) {
      setSendError(getApiErrorMessage(cause, "We couldn't send your return request. Please try again."))
      setIsSending(false)
    }
  }

  return (
    <PageContainer className="space-y-5">
      <PageHeader title="Request a return" description={`Order ${data.orderNumber}`} />

      <fieldset>
        <legend id="return-items" tabIndex={-1} className={cn(FIELD_LABEL, "focus:outline-none")}>
          Select items
        </legend>
        {showErrors && chosen.length === 0 && <p className="mb-2 text-sm font-medium text-red-600">Choose at least one item to return</p>}
        <ul className="space-y-2.5">
          {returnable.map((item, index) => {
            const quantity = selected[item.id] ?? 0
            return (
              <li key={item.id} className={cn("rounded-2xl border p-3.5", quantity > 0 ? "border-[#0062F5] bg-blue-50/50" : "border-slate-200")}>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={quantity > 0}
                    onChange={(event) => setSelected((current) => ({ ...current, [item.id]: event.target.checked ? item.remaining : 0 }))}
                    className="w-5 h-5 accent-[#0062F5] shrink-0"
                  />
                  <ProductImage src={item.imageUrl} name={item.productName} className={cn("w-11 h-11 shrink-0 rounded-lg", tintFor(index))} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-semibold text-slate-900">{item.productName}</span>
                    <span className="block text-xs text-slate-500">{item.packSize ?? `${item.remaining} ordered`}</span>
                  </span>
                </label>
                {quantity > 0 && item.remaining > 1 && (
                  <div className="mt-3 flex items-center justify-between gap-3 pl-8">
                    <span className="text-sm text-slate-600">How many?</span>
                    <QuantityStepper
                      value={quantity}
                      max={item.remaining}
                      label={item.productName}
                      onChange={(value) => setSelected((current) => ({ ...current, [item.id]: value }))}
                    />
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </fieldset>

      <SelectField id="return-reason" label="Reason for return" value={reason} options={[...RETURN_REASONS]} onChange={(value) => setReason(value as ReturnReason)} />

      <div>
        <p className={FIELD_LABEL}>
          Add a photo <span className="font-normal text-slate-500">(optional)</span>
        </p>
        {photo ? (
          <div className="relative w-32">
            {/* eslint-disable-next-line @next/next/no-img-element -- a local preview of the chosen photo */}
            <img src={photo.preview} alt="The photo you chose" className="w-32 h-32 rounded-xl object-cover border border-slate-200" />
            <button
              type="button"
              aria-label="Remove photo"
              onClick={() => setPhoto(null)}
              className={cn("absolute -top-2 -right-2 w-7 h-7 rounded-full bg-white border border-slate-200 text-slate-600 flex items-center justify-center cursor-pointer", FOCUS_RING)}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <label className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-[#0062F5]/50 bg-blue-50/40 px-4 py-6 text-center cursor-pointer focus-within:ring-2 focus-within:ring-blue-200">
            <Camera className="w-6 h-6 text-[#0062F5]" aria-hidden />
            <span className="text-sm font-semibold text-[#0062F5]">Tap to add a photo</span>
            <span className="text-xs text-slate-500">JPG, PNG or WebP</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => choosePhoto(event.target.files?.[0])} />
          </label>
        )}
        {photoError && <p className="mt-2 text-sm font-medium text-red-600">{photoError}</p>}
      </div>

      <div>
        <label htmlFor="return-details" className={FIELD_LABEL}>
          Additional details <span className="font-normal text-slate-500">(optional)</span>
        </label>
        <textarea
          id="return-details"
          rows={4}
          maxLength={DETAILS_MAX_LENGTH}
          value={details}
          onChange={(event) => setDetails(event.target.value)}
          placeholder="Tell us more about the issue"
          className={cn(FIELD, "py-3 resize-y min-h-[112px] placeholder:text-slate-400")}
        />
        <p className="mt-1 text-right text-xs text-slate-400">
          {details.length}/{DETAILS_MAX_LENGTH}
        </p>
      </div>

      <Notice icon={Info}>Return eligibility is reviewed under the shop terms.</Notice>

      <div>
        {showErrors && !agreed && <p className="mb-2 text-sm font-medium text-red-600">Agree to the return terms to send your request</p>}
        <span id="return-terms" tabIndex={-1} className="block focus:outline-none">
          <CheckboxField checked={agreed} onChange={setAgreed}>
            I have read the{" "}
            <Link href="/terms" target="_blank" className="font-semibold text-[#0062F5] underline underline-offset-2">
              return terms
            </Link>
            .
          </CheckboxField>
        </span>
      </div>

      {sendError && <ErrorState message={sendError} />}

      <button type="button" onClick={handleSend} disabled={isSending} className={actionButtonClass("primary", "justify-center")}>
        {isSending ? "Sending…" : "Send return request"}
      </button>
    </PageContainer>
  )
}

// ─── Return request received ─────────────────────────────────────────────────

const NEXT_STEPS = ["The shop team reviews your request", "Return instructions are sent if it's approved", "Your refund is confirmed separately"]

export function ReturnSent({ id }: { id: string }) {
  const returnId = useSearchParams().get("return")
  const order = useResource(id, fetchOrder, "We couldn't load your return request.")
  const request = order.data?.returns.find((item) => item.id === returnId) ?? null

  return (
    <PageContainer className="space-y-5 pt-2">
      <div role="status">
        <h1 className="text-[28px] sm:text-[32px] font-bold text-slate-900 tracking-tight leading-tight">Return request received</h1>
        <p className="mt-2 text-sm sm:text-[15px] text-slate-500 leading-relaxed">
          We&rsquo;ve received your return request and will be in touch soon.
        </p>
      </div>

      {order.isLoading && <LoadingCards count={1} label="Loading your return request" />}
      {order.error && <ErrorState message={order.error} onRetry={order.reload} />}
      {request && (
        <>
          <section aria-label="Return reference" className="rounded-2xl border border-[#DDF2E4] bg-[#F1F9F4] p-4 flex items-center gap-3">
            <span aria-hidden className="w-10 h-10 rounded-full bg-white text-emerald-700 flex items-center justify-center shrink-0">
              <Check className="w-5 h-5" />
            </span>
            <div>
              <p className="text-xs text-slate-500">Return reference</p>
              <p className="text-lg font-bold text-slate-900">{request.reference}</p>
            </div>
          </section>
          <section aria-labelledby="returned-products">
            <h2 id="returned-products" className="text-base font-bold text-slate-900">
              {request.items.length === 1 ? "Item you're returning" : "Items you're returning"}
            </h2>
            <ProductLines
              items={request.items.map((item) => ({
                key: item.orderItemId,
                name: item.productName,
                imageUrl: productImage(order.data?.items.find((line) => line.id === item.orderItemId)?.imageUrl ?? null, item.productName),
                quantity: item.quantity,
              }))}
            />
          </section>
          <SummaryList rows={[{ label: "Status", value: RETURN_STATUS_LABELS[request.status] }]} />
        </>
      )}

      <section aria-labelledby="return-next" className="rounded-2xl border border-[#DCE8FB] bg-[#F0F6FF] p-4">
        <h2 id="return-next" className="text-[15px] font-bold text-slate-900">
          What happens next
        </h2>
        <ol className="mt-2 space-y-2">
          {NEXT_STEPS.map((step, index) => (
            <li key={step} className="flex items-center gap-2.5 text-sm text-slate-600">
              <span aria-hidden className="w-5 h-5 rounded-full bg-white text-[#0062F5] text-xs font-bold flex items-center justify-center shrink-0">
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
      </section>

      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
        <AlertTriangle className="w-5 h-5 mt-0.5 text-amber-700 shrink-0" aria-hidden />
        <p className="text-sm font-medium text-amber-900">Don&rsquo;t send any items until you receive return instructions.</p>
      </div>

      <div className="space-y-3">
        <Link href={orderHref(id)} className={cn(PRIMARY_BUTTON, "flex items-center justify-center px-4")}>
          Return to order
        </Link>
        <Link href={SHOP_SUPPORT_HREF} className={actionButtonClass("outline", "justify-center border-blue-200")}>
          Contact shop support
        </Link>
      </div>
    </PageContainer>
  )
}
