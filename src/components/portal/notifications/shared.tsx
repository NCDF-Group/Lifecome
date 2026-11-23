import {
  BellRing,
  CalendarCheck,
  ClipboardList,
  MessageSquareText,
  Package,
  ShieldCheck,
  Video,
  type LucideIcon,
} from "lucide-react"
import type { Tone } from "@/components/portal/ui"
import { highlightParts, type NotificationKind, type PatientNotification } from "@/lib/notifications"

/** Each kind of notification's icon and colour, shared by the header bell and the notifications page */
export const KIND_STYLES: Record<NotificationKind, { icon: LucideIcon; tone: Tone }> = {
  booking: { icon: CalendarCheck, tone: "blue" },
  message: { icon: MessageSquareText, tone: "blue" },
  support: { icon: MessageSquareText, tone: "blue" },
  record: { icon: ClipboardList, tone: "teal" },
  call: { icon: Video, tone: "green" },
  order: { icon: Package, tone: "blue" },
  reminder: { icon: BellRing, tone: "teal" },
  policy: { icon: ShieldCheck, tone: "green" },
}

/** The notification's sentence, with names and dates in bold */
export function NotificationText({ item }: { item: PatientNotification }) {
  return (
    <>
      {!item.isRead && <span className="sr-only">Unread: </span>}
      {highlightParts(item.body, item.highlights).map((part, index) =>
        part.bold ? (
          <strong key={index} className="font-semibold text-slate-900">
            {part.text}
          </strong>
        ) : (
          <span key={index}>{part.text}</span>
        )
      )}
    </>
  )
}
