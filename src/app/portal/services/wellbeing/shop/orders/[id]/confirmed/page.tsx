import type { Metadata } from "next"
import { OrderConfirmed } from "@/components/portal/services/wellbeing/shop/ShopOrders"

export const metadata: Metadata = { title: "Order confirmed | LifeCome Health" }

export default async function OrderConfirmedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <OrderConfirmed id={id} />
}
