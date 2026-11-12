import { apiClient } from "@/lib/api-client"
import {
  toBasket,
  toShopOrder,
  toShopOrders,
  toShopProduct,
  toShopProducts,
  toShopReturn,
  type Basket,
  type CheckoutInput,
  type ReturnInput,
  type ShopOrder,
  type ShopProduct,
  type ShopReturn,
} from "@/lib/shop"

const orderOrThrow = (data: unknown) => {
  const order = toShopOrder(data)
  if (!order) throw new Error("We couldn't read this order.")
  return order
}

// Wellbeing Shop endpoints (Lifecome-Backend src/modules/shop/shop.controller.ts)
export const shopService = {
  async getProducts(params: { category?: string; search?: string } = {}): Promise<ShopProduct[]> {
    const { data } = await apiClient.get<unknown>("/shop/products", { params })
    return toShopProducts(data)
  },

  async getProduct(id: string): Promise<ShopProduct | null> {
    const { data } = await apiClient.get<unknown>(`/shop/products/${encodeURIComponent(id)}`)
    return toShopProduct(data)
  },

  async getBasket(): Promise<Basket> {
    const { data } = await apiClient.get<unknown>("/shop/basket")
    return toBasket(data)
  },

  async addToBasket(productId: string, quantity = 1): Promise<Basket> {
    const { data } = await apiClient.post<unknown>("/shop/basket/items", { productId, quantity })
    return toBasket(data)
  },

  /** A quantity of 0 removes the item */
  async setQuantity(productId: string, quantity: number): Promise<Basket> {
    const { data } = await apiClient.patch<unknown>(`/shop/basket/items/${encodeURIComponent(productId)}`, { quantity })
    return toBasket(data)
  },

  async removeFromBasket(productId: string): Promise<Basket> {
    const { data } = await apiClient.delete<unknown>(`/shop/basket/items/${encodeURIComponent(productId)}`)
    return toBasket(data)
  },

  /** Places the order and returns Stripe's payment page to send the patient to */
  async checkout(input: CheckoutInput): Promise<{ orderId: string; checkoutUrl: string }> {
    const { data } = await apiClient.post<{ order?: { id?: string }; checkoutUrl?: string }>("/shop/orders", input)
    if (!data?.order?.id || !data.checkoutUrl) throw new Error("We couldn't open the payment page. Please try again.")
    return { orderId: data.order.id, checkoutUrl: data.checkoutUrl }
  },

  /** Checks the payment with Stripe after the patient comes back from the payment page */
  async confirmPayment(orderId: string): Promise<ShopOrder> {
    const { data } = await apiClient.post<unknown>(`/shop/orders/${encodeURIComponent(orderId)}/confirm-payment`)
    return orderOrThrow(data)
  },

  async getOrders(): Promise<ShopOrder[]> {
    const { data } = await apiClient.get<unknown>("/shop/orders")
    return toShopOrders(data)
  },

  async getOrder(id: string): Promise<ShopOrder> {
    const { data } = await apiClient.get<unknown>(`/shop/orders/${encodeURIComponent(id)}`)
    return orderOrThrow(data)
  },

  async requestReturn(orderId: string, input: ReturnInput): Promise<ShopReturn> {
    const { data } = await apiClient.post<unknown>(`/shop/orders/${encodeURIComponent(orderId)}/returns`, input)
    const request = toShopReturn(data)
    if (!request) throw new Error("Your return request was sent, but we couldn't show its details.")
    return request
  },

  async getReturn(id: string): Promise<ShopReturn | null> {
    const { data } = await apiClient.get<unknown>(`/shop/returns/${encodeURIComponent(id)}`)
    return toShopReturn(data)
  },
}
