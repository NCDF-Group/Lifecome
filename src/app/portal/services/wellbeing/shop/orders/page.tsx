import type { Metadata } from "next"
import { MyOrders } from "@/components/portal/services/wellbeing/shop/ShopOrders"

export const metadata: Metadata = { title: "My orders | LifeCome Health" }

export default function OrdersPage() {
  return <MyOrders />
}
