import { apiClient, type ApiError } from "@/lib/api-client"
import { toTestOrder, toTestOrders, toTestQuote, type CheckType, type CreateTestOrderInput, type TestOrder, type TestQuote } from "@/lib/labTests"

export const QUOTE_UNAVAILABLE = "Online booking for this check isn't open yet. Message the team and they'll arrange it with you."

const orderOrThrow = (data: unknown) => {
  const order = toTestOrder(data)
  if (!order) throw new Error("We couldn't read this test.")
  return order
}

// Tests and health checks (Lifecome-Backend src/modules/lab-tests/lab-tests.controller.ts)
// Self-pay booking follows the shop's Stripe Checkout flow: create the order, send the patient
// to Stripe, then confirm the payment when Stripe sends them back.
export const labTestsService = {
  /** The patient's tests, newest first */
  async getMyTests(): Promise<TestOrder[]> {
    const { data } = await apiClient.get<unknown>("/tests/orders")
    return toTestOrders(data)
  },

  /** One test, with its result once a clinician has released it */
  async getTest(id: string): Promise<TestOrder> {
    const { data } = await apiClient.get<unknown>(`/tests/orders/${encodeURIComponent(id)}`)
    return orderOrThrow(data)
  },

  /** The self-pay fee and what it includes, from the backend's price list */
  async getQuote(checkType: CheckType): Promise<TestQuote> {
    const { data } = await apiClient.get<unknown>(`/tests/checks/${encodeURIComponent(checkType)}`).catch((cause: ApiError) => {
      // A check with no active price on the API's price list can't be booked online yet
      if (cause?.status === 404) throw new Error(QUOTE_UNAVAILABLE)
      throw cause
    })
    const quote = toTestQuote(data)
    if (!quote) throw new Error("We couldn't get the price for this check. Please try again.")
    return quote
  },

  /** Books the check and returns Stripe's payment page to send the patient to */
  async createOrder(input: CreateTestOrderInput): Promise<{ orderId: string; checkoutUrl: string }> {
    const { data } = await apiClient.post<{ order?: { id?: string }; checkoutUrl?: string }>("/tests/orders", input)
    if (!data?.order?.id || !data.checkoutUrl) throw new Error("We couldn't open the payment page. Please try again.")
    return { orderId: data.order.id, checkoutUrl: data.checkoutUrl }
  },

  /** Checks the payment with Stripe after the patient comes back from the payment page */
  async confirmPayment(id: string): Promise<TestOrder> {
    const { data } = await apiClient.post<unknown>(`/tests/orders/${encodeURIComponent(id)}/confirm-payment`)
    return orderOrThrow(data)
  },
}
