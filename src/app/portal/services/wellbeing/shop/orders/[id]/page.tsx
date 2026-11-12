import type { Metadata } from "next"
import { OrderDetail } from "@/components/portal/services/wellbeing/shop/ShopOrders"

export const metadata: Metadata = { title: "Order details | LifeCome Health" }

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <OrderDetail id={id} />
}
