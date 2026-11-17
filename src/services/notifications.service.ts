import { apiClient } from "@/lib/api-client"
import { toNotificationFeed, type NotificationFeed } from "@/lib/notifications"

// In-app notifications (Lifecome-Backend src/modules/patient-notifications/patient-notifications.controller.ts)
export const notificationsService = {
  /** The latest notifications, newest first, with how many are unread */
  async getFeed(): Promise<NotificationFeed> {
    const { data } = await apiClient.get<unknown>("/me/notifications")
    return toNotificationFeed(data)
  },

  async markRead(id: string): Promise<void> {
    await apiClient.post(`/me/notifications/${encodeURIComponent(id)}/read`)
  },

  async markAllRead(): Promise<void> {
    await apiClient.post("/me/notifications/read-all")
  },
}
