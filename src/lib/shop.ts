import { unwrapList } from "./utils"

// Wellbeing Shop (Lifecome-Backend src/modules/shop). Prices are pence, as the API sends them.

export const SHOP_CATEGORIES = [
  { id: "all", label: "All" },
  { id: "supplements", label: "Supplements" },
  { id: "everyday_wellbeing", label: "Everyday wellbeing" },
] as const
export type ShopCategoryFilter = (typeof SHOP_CATEGORIES)[number]["id"]

/** The design's jar artwork for our own supplements */
export const SUPPLEMENT_JARS = [
  { name: "Vitamin D3", packSize: "30 tablets", src: "/images/shop/vitamin-d3.svg", match: /vitamin\s*d/i },
  { name: "Magnesium", packSize: "60 capsules", src: "/images/shop/magnesium.svg", match: /magnesium/i },
] as const

/** Vitamin D and magnesium products always show the design's jar; other products use the catalogue's image */
export const productImage = (imageUrl: string | null, name: string) =>
  SUPPLEMENT_JARS.find((jar) => jar.match.test(name))?.src ?? imageUrl

/**
 * Brings older catalogue category names (e.g. "vitamins_supplements", "herbal_remedies")
 * onto the shop's two categories, so the filter chips find them.
 */
export function shopCategory(raw: string | null): string {
  const value = (raw ?? "").toLowerCase()
  if (/supplement|vitamin|mineral/.test(value)) return "supplements"
  if (/everyday|wellbeing|herbal|remed|tea|sleep/.test(value)) return "everyday_wellbeing"
  return value
}

export interface ShopProduct {
  id: string
  name: string
  category: string
  description: string
  packSize: string | null
  productType: string | null
  pricePence: number
  stockQuantity: number
  ingredients: string | null
  usageInstructions: string | null
  warnings: string | null
  imageUrl: string | null
}

export interface BasketItem {
  productId: string
  name: string
  packSize: string | null
  pricePence: number
  imageUrl: string | null
  stockQuantity: number
  quantity: number
  /** Still on sale and in stock for this quantity */
  available: boolean
}

export interface Basket {
  items: BasketItem[]
  itemCount: number
  subtotalPence: number
  deliveryPence: number
  totalPence: number
  freeDeliveryFromPence: number | null
}

export interface ShippingAddress {
  recipientName: string
  addressLine1: string
  addressLine2?: string
  city: string
  postcode: string
  deliveryInstructions?: string
}

export type OrderStatus = "pending" | "processing" | "dispatched" | "delivered" | "cancelled"
export type PaymentStatus = "pending" | "paid" | "expired" | "refunded" | "partially_refunded" | "unpaid"

export interface OrderItem {
  id: string
  productId: string
  productName: string
  quantity: number
  unitPricePence: number
  totalPricePence: number
  imageUrl: string | null
  packSize: string | null
}

export type ReturnStatus = "submitted" | "approved" | "rejected" | "refunded"

export interface ShopReturn {
  id: string
  reference: string
  orderId: string
  items: { orderItemId: string; productName: string; quantity: number }[]
  reason: string
  status: ReturnStatus
  refundedPence: number
  createdAt: string | null
}

export interface ShopOrder {
  id: string
  orderNumber: string
  status: OrderStatus
  paymentStatus: PaymentStatus
  subtotalPence: number
  deliveryPence: number
  totalPence: number
  refundedPence: number
  receiptUrl: string | null
  contactEmail: string | null
  shippingAddress: ShippingAddress | null
  trackingCarrier: string | null
  trackingNumber: string | null
  paidAt: string | null
  dispatchedAt: string | null
  deliveredAt: string | null
  cancelledAt: string | null
  createdAt: string | null
  items: OrderItem[]
  returns: ShopReturn[]
}

/** Body of POST /shop/orders */
export interface CheckoutInput {
  shippingAddress: ShippingAddress
  contactEmail: string
  acceptTerms: true
}

export const RETURN_REASONS = [
  { value: "arrived_damaged", label: "Item arrived damaged" },
  { value: "wrong_item", label: "I received the wrong item" },
  { value: "not_as_described", label: "Item isn't as described" },
  { value: "changed_mind", label: "I changed my mind" },
  { value: "other", label: "Another reason" },
] as const
export type ReturnReason = (typeof RETURN_REASONS)[number]["value"]

/** Body of POST /shop/orders/:id/returns */
export interface ReturnInput {
  items: { orderItemId: string; quantity: number }[]
  reason: ReturnReason
  details?: string
  photo?: { contentType: "image/jpeg" | "image/png" | "image/webp"; data: string }
  acceptTerms: true
}

// ─── Labels ──────────────────────────────────────────────────────────────────

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Awaiting payment",
  processing: "Preparing your order",
  dispatched: "Dispatched",
  delivered: "Delivered",
  cancelled: "Cancelled",
}

export const RETURN_STATUS_LABELS: Record<ReturnStatus, string> = {
  submitted: "Awaiting review",
  approved: "Approved",
  rejected: "Not approved",
  refunded: "Refunded",
}

export const isInProgress = (order: ShopOrder) => order.status === "processing" || order.status === "dispatched"
export const canReturn = (order: ShopOrder) =>
  (order.status === "dispatched" || order.status === "delivered") &&
  (order.paymentStatus === "paid" || order.paymentStatus === "partially_refunded")

// ─── Response mapping ────────────────────────────────────────────────────────

type Raw = Record<string, unknown>
const asObject = (value: unknown): Raw | null => (value && typeof value === "object" && !Array.isArray(value) ? (value as Raw) : null)
const str = (source: Raw | null, key: string) => {
  const value = source?.[key]
  return typeof value === "string" && value.trim() ? value : null
}
const num = (source: Raw | null, key: string, fallback = 0) => {
  const value = source?.[key]
  return typeof value === "number" && Number.isFinite(value) ? value : fallback
}
const listOf = <T>(data: unknown, map: (raw: unknown) => T | null) =>
  unwrapList(data)
    .map(map)
    .filter((item): item is T => item !== null)

export function toShopProduct(raw: unknown): ShopProduct | null {
  const source = asObject(raw)
  const id = str(source, "id")
  if (!source || !id) return null
  return {
    id,
    name: str(source, "name") ?? "",
    category: shopCategory(str(source, "category")),
    description: str(source, "description") ?? "",
    packSize: str(source, "packSize"),
    productType: str(source, "productType"),
    pricePence: num(source, "pricePence"),
    stockQuantity: num(source, "stockQuantity"),
    ingredients: str(source, "ingredients"),
    usageInstructions: str(source, "usageInstructions"),
    warnings: str(source, "warnings"),
    imageUrl: productImage(str(source, "imageUrl"), str(source, "name") ?? ""),
  }
}
export const toShopProducts = (data: unknown) => listOf(data, toShopProduct)

export function toBasket(raw: unknown): Basket {
  const source = asObject(raw)
  const items = listOf(source?.items, (item): BasketItem | null => {
    const row = asObject(item)
    const productId = str(row, "productId")
    if (!row || !productId) return null
    return {
      productId,
      name: str(row, "name") ?? "",
      packSize: str(row, "packSize"),
      pricePence: num(row, "pricePence"),
      imageUrl: productImage(str(row, "imageUrl"), str(row, "name") ?? ""),
      stockQuantity: num(row, "stockQuantity"),
      quantity: num(row, "quantity", 1),
      available: row.available !== false,
    }
  })
  return {
    items,
    itemCount: num(source, "itemCount", items.reduce((count, item) => count + item.quantity, 0)),
    subtotalPence: num(source, "subtotalPence"),
    deliveryPence: num(source, "deliveryPence"),
    totalPence: num(source, "totalPence"),
    freeDeliveryFromPence: typeof source?.freeDeliveryFromPence === "number" ? source.freeDeliveryFromPence : null,
  }
}

function toShopReturn(raw: unknown): ShopReturn | null {
  const source = asObject(raw)
  const id = str(source, "id")
  if (!source || !id) return null
  const status = str(source, "status")
  return {
    id,
    reference: str(source, "reference") ?? id,
    orderId: str(source, "orderId") ?? "",
    items: listOf(source.items, (item) => {
      const row = asObject(item)
      return row ? { orderItemId: str(row, "orderItemId") ?? "", productName: str(row, "productName") ?? "", quantity: num(row, "quantity", 1) } : null
    }),
    reason: str(source, "reason") ?? "other",
    status: (["submitted", "approved", "rejected", "refunded"] as const).find((value) => value === status) ?? "submitted",
    refundedPence: num(source, "refundedPence"),
    createdAt: str(source, "createdAt"),
  }
}
export { toShopReturn }

const ORDER_STATUSES: OrderStatus[] = ["pending", "processing", "dispatched", "delivered", "cancelled"]
const PAYMENT_STATUSES: PaymentStatus[] = ["pending", "paid", "expired", "refunded", "partially_refunded", "unpaid"]

export function toShopOrder(raw: unknown): ShopOrder | null {
  const source = asObject(raw)
  const id = str(source, "id")
  if (!source || !id) return null
  const address = asObject(source.shippingAddress)
  const status = str(source, "status") as OrderStatus | null
  const paymentStatus = str(source, "paymentStatus") as PaymentStatus | null
  return {
    id,
    orderNumber: str(source, "orderNumber") ?? id,
    status: status && ORDER_STATUSES.includes(status) ? status : "pending",
    paymentStatus: paymentStatus && PAYMENT_STATUSES.includes(paymentStatus) ? paymentStatus : "pending",
    subtotalPence: num(source, "subtotalPence"),
    deliveryPence: num(source, "deliveryPence"),
    totalPence: num(source, "totalPence"),
    refundedPence: num(source, "refundedPence"),
    receiptUrl: str(source, "receiptUrl"),
    contactEmail: str(source, "contactEmail"),
    shippingAddress: address
      ? {
          recipientName: str(address, "recipientName") ?? "",
          addressLine1: str(address, "addressLine1") ?? "",
          addressLine2: str(address, "addressLine2") ?? undefined,
          city: str(address, "city") ?? "",
          postcode: str(address, "postcode") ?? "",
          deliveryInstructions: str(address, "deliveryInstructions") ?? undefined,
        }
      : null,
    trackingCarrier: str(source, "trackingCarrier"),
    trackingNumber: str(source, "trackingNumber"),
    paidAt: str(source, "paidAt"),
    dispatchedAt: str(source, "dispatchedAt"),
    deliveredAt: str(source, "deliveredAt"),
    cancelledAt: str(source, "cancelledAt"),
    createdAt: str(source, "createdAt"),
    items: listOf(source.items, (item): OrderItem | null => {
      const row = asObject(item)
      const itemId = str(row, "id")
      if (!row || !itemId) return null
      return {
        id: itemId,
        productId: str(row, "productId") ?? "",
        productName: str(row, "productName") ?? "",
        quantity: num(row, "quantity", 1),
        unitPricePence: num(row, "unitPricePence"),
        totalPricePence: num(row, "totalPricePence"),
        imageUrl: productImage(str(row, "imageUrl"), str(row, "productName") ?? ""),
        packSize: str(row, "packSize"),
      }
    }),
    returns: listOf(source.returns, toShopReturn),
  }
}
export const toShopOrders = (data: unknown) => listOf(data, toShopOrder)

// ─── Formatting ──────────────────────────────────────────────────────────────

export const formatPrice = (pence: number) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(pence / 100)

const shortDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/London" })
/** "21 Oct 2026" */
export const formatOrderDate = (iso: string | null) => (iso ? shortDate.format(new Date(iso)) : null)

export const itemCountLabel = (count: number) => `${count} item${count === 1 ? "" : "s"}`

/** The line under a product name: "30 tablets · Food supplement" */
export const productSubtitle = (product: { packSize: string | null; productType?: string | null }) =>
  [product.packSize, product.productType].filter(Boolean).join(" · ")

export function addressLines(address: ShippingAddress) {
  return [address.recipientName, address.addressLine1, address.addressLine2, `${address.city} ${address.postcode}`].filter(
    (line): line is string => Boolean(line && line.trim())
  )
}
