"use client"

import React, { useCallback, useEffect, useState } from "react"
import Image from "next/image"
import { Minus, Plus, ShoppingBag } from "lucide-react"
import { SummaryList } from "@/components/portal/appointments/shared"
import { StatusChip, type ChipTone } from "@/components/portal/ui"
import { getApiErrorMessage } from "@/lib/api-client"
import { ROUTES } from "@/lib/constants"
import { ORDER_STATUS_LABELS, formatPrice, type Basket, type ShopOrder } from "@/lib/shop"
import { cn } from "@/lib/utils"
import { shopService } from "@/services/shop.service"

export const productHref = (id: string) => `${ROUTES.PORTAL.SHOP}/products/${encodeURIComponent(id)}`
export const orderHref = (id: string) => `${ROUTES.PORTAL.SHOP_ORDERS}/${encodeURIComponent(id)}`

/** Shop and order questions go to the Wellbeing team */
export const SHOP_SUPPORT_HREF = `${ROUTES.PORTAL.NEW_MESSAGE}?team=wellbeing&topic=wellbeing_coaching`

/** Product tiles alternate the design's blue and green tints */
export const tintFor = (index: number) => (index % 2 === 0 ? "bg-[#EAF2FE]" : "bg-[#EAF6EE]")

export function ProductImage({
  src,
  name,
  className,
  sizes = "200px",
  decorative = false,
}: {
  src: string | null
  name: string
  className?: string
  sizes?: string
  /** The product's name is already written beside the picture */
  decorative?: boolean
}) {
  return (
    <div className={cn("relative overflow-hidden flex items-center justify-center", className)}>
      {src ? (
        <Image src={src} alt={decorative ? "" : name} fill sizes={sizes} className="object-contain p-1.5" />
      ) : (
        <ShoppingBag className="w-1/3 h-1/3 max-w-12 max-h-12 text-[#0062F5]/60" aria-hidden />
      )}
    </div>
  )
}

export interface ProductLine {
  key: string
  name: string
  imageUrl: string | null
  quantity: number
  /** Line total; left out where prices aren't shown */
  totalPence?: number
}

/** The products in a basket, order or return, each with its picture */
export function ProductLines({ items, className }: { items: ProductLine[]; className?: string }) {
  return (
    <ul className={cn("divide-y divide-slate-100", className)}>
      {items.map((item, index) => (
        <li key={item.key} className="flex items-center gap-3 py-3">
          <ProductImage src={item.imageUrl} name={item.name} decorative className={cn("w-12 h-12 shrink-0 rounded-lg", tintFor(index))} />
          <span className="flex-1 min-w-0 text-sm sm:text-[15px] text-slate-700">
            {item.name} × {item.quantity}
          </span>
          {item.totalPence !== undefined && (
            <span className="text-sm sm:text-[15px] font-semibold text-slate-900">{formatPrice(item.totalPence)}</span>
          )}
        </li>
      ))}
    </ul>
  )
}

/** An order's products as ProductLines rows */
export const orderLines = (order: ShopOrder, withPrices = true): ProductLine[] =>
  order.items.map((item) => ({
    key: item.id,
    name: item.productName,
    imageUrl: item.imageUrl,
    quantity: item.quantity,
    totalPence: withPrices ? item.totalPricePence : undefined,
  }))

export function QuantityStepper({
  value,
  max,
  onChange,
  label,
  disabled,
}: {
  value: number
  max: number
  onChange: (value: number) => void
  /** e.g. "Vitamin D3", for the buttons' labels */
  label: string
  disabled?: boolean
}) {
  const button =
    "w-9 h-9 rounded-lg flex items-center justify-center text-[#0062F5] hover:bg-blue-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
  return (
    <div className="inline-flex items-center gap-1 rounded-xl bg-[#EEF4FE] px-1 py-1">
      <button type="button" aria-label={`Fewer ${label}`} className={button} disabled={disabled || value <= 1} onClick={() => onChange(value - 1)}>
        <Minus className="w-4 h-4" />
      </button>
      <span aria-live="polite" aria-label={`Quantity ${value}`} className="w-7 text-center text-[15px] font-semibold text-slate-900">
        {value}
      </span>
      <button type="button" aria-label={`More ${label}`} className={button} disabled={disabled || value >= max} onClick={() => onChange(value + 1)}>
        <Plus className="w-4 h-4" />
      </button>
    </div>
  )
}

/** The basket, kept in the page so each change shows straight away */
export function useBasket() {
  const [basket, setBasket] = useState<Basket | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isUpdating, setIsUpdating] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    shopService.getBasket().then(
      (data) => active && (setBasket(data), setError(null)),
      (cause) => active && setError(getApiErrorMessage(cause, "We couldn't load your basket."))
    )
    return () => {
      active = false
    }
  }, [attempt])

  /** Runs a basket change; returns false, with `error` set, if it failed */
  const apply = useCallback(async (change: () => Promise<Basket>) => {
    setIsUpdating(true)
    setError(null)
    try {
      setBasket(await change())
      return true
    } catch (cause) {
      setError(getApiErrorMessage(cause, "We couldn't update your basket. Please try again."))
      return false
    } finally {
      setIsUpdating(false)
    }
  }, [])

  return { basket, error, isUpdating, apply, reload: () => setAttempt((count) => count + 1) }
}

export function TotalsList({ subtotalPence, deliveryPence, totalPence }: { subtotalPence: number; deliveryPence: number; totalPence: number }) {
  return (
    <SummaryList
      rows={[
        { label: "Items", value: formatPrice(subtotalPence) },
        { label: "Delivery", value: deliveryPence === 0 ? "Free" : formatPrice(deliveryPence) },
        { label: "Total", value: <span className="text-base font-bold">{formatPrice(totalPence)}</span> },
      ]}
    />
  )
}

const ORDER_TONES: Record<ShopOrder["status"], ChipTone> = {
  pending: "amber",
  processing: "blue",
  dispatched: "blue",
  delivered: "green",
  cancelled: "grey",
}

export function OrderStatusChip({ order }: { order: ShopOrder }) {
  const refunded = order.paymentStatus === "refunded" ? " · Refunded" : order.paymentStatus === "partially_refunded" ? " · Part refunded" : ""
  return (
    <StatusChip tone={ORDER_TONES[order.status]}>
      {ORDER_STATUS_LABELS[order.status]}
      {refunded}
    </StatusChip>
  )
}
