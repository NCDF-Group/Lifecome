import type { Metadata } from "next"
import { ShopBasket } from "@/components/portal/services/wellbeing/shop/ShopBrowse"

export const metadata: Metadata = { title: "Your basket | LifeCome Health" }

export default function BasketPage() {
  return <ShopBasket />
}
