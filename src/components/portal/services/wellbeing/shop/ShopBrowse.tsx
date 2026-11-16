"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { ChevronDown, Info, Plus, Search, ShoppingBag, Truck, X } from "lucide-react"
import { actionButtonClass } from "@/components/portal/appointments/shared"
import { Notice } from "@/components/portal/messages/shared"
import { PRIMARY_BUTTON } from "@/components/portal/styles"
import { EmptyState, ErrorState, FOCUS_RING, LoadingCards, PageContainer, PageHeader } from "@/components/portal/ui"
import { useResource } from "@/hooks/useResource"
import { ROUTES } from "@/lib/constants"
import {
  SHOP_CATEGORIES,
  formatPrice,
  itemCountLabel,
  productSubtitle,
  type ShopCategoryFilter,
  type ShopProduct,
} from "@/lib/shop"
import { cn } from "@/lib/utils"
import { shopService } from "@/services/shop.service"
import { ServiceRow } from "../../shared"
import { ProductImage, QuantityStepper, TotalsList, productHref, tintFor, useBasket } from "./shared"

const SUPPLEMENT_NOTICE = "Food supplements are not a substitute for a varied, balanced diet or for clinical care."

// ─── Wellbeing Shop ──────────────────────────────────────────────────────────

// Filtered here rather than by the API, so older category names still land under the right chip
const fetchProducts = async (key: string) => {
  const [category, search] = JSON.parse(key) as [string, string]
  const products = await shopService.getProducts({ search: search || undefined })
  return category === "all" ? products : products.filter((product) => product.category === category)
}

export function ShopHome() {
  const [category, setCategory] = useState<ShopCategoryFilter>("all")
  const [query, setQuery] = useState("")
  const [search, setSearch] = useState("")
  const products = useResource(JSON.stringify([category, search]), fetchProducts, "We couldn't load the shop.")
  const { basket, error: basketError, isUpdating, apply } = useBasket()
  const [added, setAdded] = useState<string | null>(null)

  // Searches once typing pauses
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(query.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [query])

  const addToBasket = async (product: ShopProduct) => {
    if (await apply(() => shopService.addToBasket(product.id))) setAdded(product.name)
  }

  return (
    <PageContainer className="space-y-5">
      <PageHeader
        eyebrow={<span className="text-xs sm:text-[13px] font-bold uppercase tracking-wider text-emerald-700">Wellbeing Shop</span>}
        title="Your wellbeing, every day"
        description="Supplements and everyday essentials for your routine."
      />

      <div className="relative">
        <label htmlFor="shop-search" className="sr-only">
          Search products
        </label>
        <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" aria-hidden />
        <input
          id="shop-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search products"
          maxLength={100}
          className="w-full min-h-[48px] rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0062F5] focus:ring-2 focus:ring-blue-100"
        />
      </div>

      <div role="group" aria-label="Filter products" className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {SHOP_CATEGORIES.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={category === option.id}
            onClick={() => setCategory(option.id)}
            className={cn(
              "shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors cursor-pointer",
              category === option.id ? "bg-[#0062F5] border-[#0062F5] text-white" : "bg-white border-slate-200 text-slate-700 hover:border-[#0062F5]",
              FOCUS_RING
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      {products.isLoading && <LoadingCards count={2} label="Loading products" />}
      {products.error && <ErrorState message={products.error} onRetry={products.reload} />}
      {products.data && products.data.length === 0 && (
        <EmptyState
          icon={ShoppingBag}
          title={search ? "No products match your search" : "No products here yet"}
          description={search ? "Try a different word, or browse all products." : "Check back soon."}
        />
      )}
      {products.data && products.data.length > 0 && (
        <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
          {products.data.map((product, index) => {
            const inStock = product.stockQuantity > 0
            return (
              <li key={product.id} className="relative rounded-xl border border-slate-200 bg-white overflow-hidden">
                <Link href={productHref(product.id)} className={cn("block", FOCUS_RING)}>
                  <ProductImage src={product.imageUrl} name={product.name} sizes="160px" className={cn("aspect-[16/10]", tintFor(index))} />
                  <div className="p-2.5 pr-11">
                    <p className="text-sm font-bold text-slate-900 leading-snug">{product.name}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500 leading-snug">{productSubtitle(product)}</p>
                    <p className="mt-1.5 text-sm font-bold text-slate-900">{formatPrice(product.pricePence)}</p>
                    {!inStock && <p className="mt-1 text-xs font-semibold text-slate-500">Out of stock</p>}
                  </div>
                </Link>
                {inStock && (
                  <button
                    type="button"
                    aria-label={`Add ${product.name} to basket`}
                    disabled={isUpdating}
                    onClick={() => addToBasket(product)}
                    className={cn(
                      "absolute bottom-2.5 right-2.5 w-8 h-8 rounded-full bg-[#0062F5] hover:bg-[#0052cc] text-white flex items-center justify-center disabled:opacity-50 cursor-pointer",
                      FOCUS_RING
                    )}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <p role="status" className="sr-only">
        {added ? `${added} added to your basket` : ""}
      </p>
      {basketError && <ErrorState message={basketError} />}

      <Link href={ROUTES.PORTAL.SHOP_BASKET} className={cn(PRIMARY_BUTTON, "flex items-center justify-center px-4")}>
        View basket ({basket?.itemCount ?? 0})
      </Link>

      <ServiceRow
        size="lg"
        item={{ title: "My orders", description: "Track deliveries and manage returns", href: ROUTES.PORTAL.SHOP_ORDERS, icon: Truck, tone: "blue" }}
      />

      <Notice icon={Info}>{SUPPLEMENT_NOTICE}</Notice>
    </PageContainer>
  )
}

// ─── Product details ─────────────────────────────────────────────────────────

const fetchProduct = (id: string) => shopService.getProduct(id)

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-xl border border-[#DCE8FB] bg-[#F0F6FF]">
      <summary className={cn("flex items-center justify-between gap-3 px-3.5 py-2.5 cursor-pointer list-none text-sm font-semibold text-slate-900", FOCUS_RING)}>
        {title}
        <ChevronDown className="w-4 h-4 text-[#0062F5] transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="px-3.5 pb-3.5 text-sm text-slate-600 leading-relaxed whitespace-pre-line">{children}</div>
    </details>
  )
}

const ON_LABEL = "See the product label."

/** The product page's buttons, a step smaller than the portal's full-size actions */
const PRODUCT_BUTTON = "justify-center min-h-11 py-2.5 gap-2 text-[15px] sm:text-[15px]"

export function ProductDetail({ id }: { id: string }) {
  const product = useResource(id, fetchProduct, "We couldn't load this product.")
  const { basket, error, isUpdating, apply } = useBasket()
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)
  const data = product.data

  if (!data) {
    return (
      <PageContainer className="space-y-4">
        {product.isLoading && <LoadingCards count={2} label="Loading product" />}
        {product.error && <ErrorState message={product.error} onRetry={product.reload} />}
      </PageContainer>
    )
  }

  const inBasket = basket?.items.find((item) => item.productId === data.id)?.quantity ?? 0
  const canAdd = Math.max(0, data.stockQuantity - inBasket)
  const isSupplement = data.category === "supplements"
  const directions = [data.usageInstructions, data.warnings].filter(Boolean).join("\n\n")

  const handleAdd = async () => {
    if (await apply(() => shopService.addToBasket(data.id, quantity))) {
      setAdded(true)
      setQuantity(1)
    }
  }

  return (
    <PageContainer narrow className="max-w-[560px] space-y-4 sm:space-y-4">
      <ProductImage src={data.imageUrl} name={data.name} sizes="(max-width: 640px) 100vw, 560px" className="h-44 sm:h-52 rounded-2xl bg-[#EAF2FE]" />

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight leading-snug">{data.name}</h1>
          {productSubtitle(data) && <p className="mt-0.5 text-[13px] text-slate-500">{productSubtitle(data)}</p>}
          <p className="mt-1.5 text-lg font-bold text-[#0062F5]">{formatPrice(data.pricePence)}</p>
        </div>
        {canAdd > 0 && <QuantityStepper value={Math.min(quantity, canAdd)} max={canAdd} onChange={setQuantity} label={data.name} disabled={isUpdating} />}
      </div>

      <div className="space-y-2">
        <Section title="Product information">{data.description}</Section>
        {(isSupplement || data.ingredients) && <Section title="Ingredients and allergens">{data.ingredients ?? ON_LABEL}</Section>}
        {(isSupplement || directions) && <Section title="Directions and cautions">{directions || ON_LABEL}</Section>}
      </div>

      {isSupplement && (
        <Notice icon={Info}>Read the product label before use. Ask a pharmacist if you&rsquo;re unsure whether it&rsquo;s suitable for you.</Notice>
      )}

      {error && <ErrorState message={error} />}
      {added && (
        <p role="status" className="text-sm font-medium text-emerald-700">
          Added to your basket.{" "}
          <Link href={ROUTES.PORTAL.SHOP_BASKET} className="font-semibold text-[#0062F5] underline underline-offset-2">
            View basket
          </Link>
        </p>
      )}

      {data.stockQuantity <= 0 ? (
        <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-center text-sm font-semibold text-slate-600">Out of stock</p>
      ) : canAdd === 0 ? (
        <Link href={ROUTES.PORTAL.SHOP_BASKET} className={actionButtonClass("outline", PRODUCT_BUTTON)}>
          All available stock is in your basket
        </Link>
      ) : (
        <button type="button" onClick={handleAdd} disabled={isUpdating} className={actionButtonClass("primary", PRODUCT_BUTTON)}>
          <ShoppingBag className="w-4 h-4" aria-hidden />
          {isUpdating ? "Adding…" : "Add to basket"}
        </button>
      )}
    </PageContainer>
  )
}

// ─── Basket ──────────────────────────────────────────────────────────────────

export function ShopBasket() {
  const { basket, error, isUpdating, apply, reload } = useBasket()
  const unavailable = basket?.items.some((item) => !item.available) ?? false

  return (
    <PageContainer className="space-y-5">
      <PageHeader title="Your basket" description={basket ? itemCountLabel(basket.itemCount) : undefined} />

      {!basket && !error && <LoadingCards count={2} label="Loading your basket" />}
      {error && <ErrorState message={error} onRetry={basket ? undefined : reload} />}

      {basket && basket.items.length === 0 && (
        <EmptyState
          icon={ShoppingBag}
          title="Your basket is empty"
          description="Browse the shop to add products."
          action={
            <Link href={ROUTES.PORTAL.SHOP} className={actionButtonClass("primary", "justify-center px-5")}>
              Browse the shop
            </Link>
          }
        />
      )}

      {basket && basket.items.length > 0 && (
        <>
          <ul className="divide-y divide-slate-100">
            {basket.items.map((item, index) => (
              <li key={item.productId} className="flex gap-3.5 py-4 first:pt-0">
                <ProductImage src={item.imageUrl} name={item.name} className={cn("w-[72px] h-[72px] shrink-0 rounded-xl", tintFor(index))} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link href={productHref(item.productId)} className="text-[15px] font-bold text-slate-900 hover:underline">
                        {item.name}
                      </Link>
                      <p className="text-xs text-slate-500">{formatPrice(item.pricePence)} each</p>
                    </div>
                    <p className="text-lg font-bold text-slate-900">{formatPrice(item.pricePence * item.quantity)}</p>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <QuantityStepper
                      value={item.quantity}
                      max={Math.max(item.quantity, item.stockQuantity)}
                      label={item.name}
                      disabled={isUpdating}
                      onChange={(quantity) => apply(() => shopService.setQuantity(item.productId, quantity))}
                    />
                    <button
                      type="button"
                      aria-label={`Remove ${item.name}`}
                      disabled={isUpdating}
                      onClick={() => apply(() => shopService.removeFromBasket(item.productId))}
                      className={cn("w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer", FOCUS_RING)}
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  {!item.available && (
                    <p className="mt-2 text-sm font-medium text-red-600">
                      {item.stockQuantity > 0 ? `Only ${item.stockQuantity} available. Lower the quantity to continue.` : "Out of stock. Remove it to continue."}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>

          <TotalsList subtotalPence={basket.subtotalPence} deliveryPence={basket.deliveryPence} totalPence={basket.totalPence} />
          {basket.freeDeliveryFromPence && basket.deliveryPence > 0 && (
            <p className="text-sm text-slate-500">Free delivery on orders of {formatPrice(basket.freeDeliveryFromPence)} or more.</p>
          )}

          <div className="space-y-3">
            {unavailable ? (
              <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center text-[15px] font-semibold text-slate-600">
                Update your basket to continue
              </p>
            ) : (
              <Link href={`${ROUTES.PORTAL.SHOP_CHECKOUT}?step=1`} className={cn(PRIMARY_BUTTON, "flex items-center justify-center px-4")}>
                Continue to delivery
              </Link>
            )}
            <Link href={ROUTES.PORTAL.SHOP} className={actionButtonClass("outline", "justify-center border-blue-200")}>
              Continue shopping
            </Link>
          </div>
        </>
      )}
    </PageContainer>
  )
}
