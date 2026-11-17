import type { Metadata } from "next"
import { Notifications } from "@/components/portal/notifications/Notifications"

export const metadata: Metadata = { title: "Notifications | LifeCome Health" }

export default function NotificationsPage() {
  return <Notifications />
}
