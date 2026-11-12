import { Suspense } from "react"
import type { Metadata } from "next"
import { ShopCheckout } from "@/components/portal/services/wellbeing/shop/ShopCheckout"

export const metadata: Metadata = { title: "Checkout | LifeCome Health" }

export default function CheckoutPage() {
  return (
    <Suspense>
      <ShopCheckout />
    </Suspense>
  )
}
