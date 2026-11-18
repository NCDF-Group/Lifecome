import { apiClient } from "@/lib/api-client"
import {
  toClaimsSupport,
  type ClaimsSupport,
  toInsuranceEnquiry,
  toInsurancePolicies,
  toInsurancePolicy,
  toInsuranceProviders,
  type InsuranceEnquiry,
  type InsuranceEnquiryInput,
  type InsurancePolicy,
  type InsuranceProvider,
  type LinkPolicyInput,
} from "@/lib/insurance"

// Insurance endpoints (Lifecome-Backend src/modules/insurance/insurance.controller.ts)
export const insuranceService = {
  /** How claims work and which insurers patients can contact; public guidance, not a claim */
  async getClaimsSupport(): Promise<ClaimsSupport> {
    const { data } = await apiClient.get<unknown>("/insurance/claims-support")
    return toClaimsSupport(data)
  },

  /** Sends an enquiry about taking out cover to the LifeCome insurance team */
  async createEnquiry(input: InsuranceEnquiryInput): Promise<InsuranceEnquiry> {
    const { data } = await apiClient.post<unknown>("/insurance/enquiries", input)
    const enquiry = toInsuranceEnquiry(data)
    if (!enquiry) throw new Error("Your enquiry was sent, but we couldn't show its details.")
    return enquiry
  },

  /** Insurers a policy can be linked from */
  async getProviders(): Promise<InsuranceProvider[]> {
    const { data } = await apiClient.get<unknown>("/insurance/providers")
    return toInsuranceProviders(data)
  },

  async linkPolicy(input: LinkPolicyInput): Promise<InsurancePolicy> {
    const { data } = await apiClient.post<unknown>("/insurance/policies/link", input)
    const policy = toInsurancePolicy(data)
    if (!policy) throw new Error("Your policy was added, but we couldn't show its details.")
    return policy
  },

  async getMyPolicies(): Promise<InsurancePolicy[]> {
    const { data } = await apiClient.get<unknown>("/insurance/my-policies")
    return toInsurancePolicies(data)
  },

  async getPolicy(id: string): Promise<InsurancePolicy | null> {
    const { data } = await apiClient.get<unknown>(`/insurance/my-policies/${encodeURIComponent(id)}`)
    return toInsurancePolicy(data)
  },

  async unlinkPolicy(id: string): Promise<void> {
    await apiClient.delete(`/insurance/my-policies/${encodeURIComponent(id)}`)
  },
}
