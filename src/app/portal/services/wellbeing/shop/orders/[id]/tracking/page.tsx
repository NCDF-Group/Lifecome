import type { Metadata } from "next"
import { OrderTracking } from "@/components/portal/services/wellbeing/shop/ShopOrders"

export const metadata: Metadata = { title: "Order tracking | LifeCome Health" }

export default async function OrderTrackingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <OrderTracking id={id} />
}
