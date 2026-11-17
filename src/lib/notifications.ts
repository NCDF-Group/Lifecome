import { ROUTES } from "./constants"

// The patient's in-app notification feed (Lifecome-Backend src/modules/patient-notifications)

export type NotificationKind = "booking" | "message" | "support" | "record"

export interface PatientNotification {
  id: string
  kind: NotificationKind
  body: string
  /** Parts of `body` shown in bold, such as a clinician's name or a date */
  highlights: string[]
  /** A quoted snippet shown under the body, such as the care team's reply */
  preview: string | null
  actionLabel: string | null
  href: string | null
  isRead: boolean
  createdAt: string
}

export interface NotificationFeed {
  items: PatientNotification[]
  unreadCount: number
}

// ─── Response mapping ────────────────────────────────────────────────────────

type Raw = Record<string, unknown>
const asObject = (value: unknown): Raw | null => (value && typeof value === "object" && !Array.isArray(value) ? (value as Raw) : null)
const str = (source: Raw | null, key: string) => {
  const value = source?.[key]
  return typeof value === "string" && value.trim() ? value : null
}
const KINDS: NotificationKind[] = ["booking", "message", "support", "record"]

/** Where a notification's button leads; the API names the area and the item within it */
function notificationHref(target: string | null, ref: string | null): string | null {
  const id = ref ? encodeURIComponent(ref) : null
  switch (target) {
    case "booking":
      return id ? `${ROUTES.PORTAL.APPOINTMENTS}/${id}` : ROUTES.PORTAL.APPOINTMENTS
    case "messages":
      return id ? `${ROUTES.PORTAL.MESSAGES}/${id}` : ROUTES.PORTAL.MESSAGES
    case "records":
      return ROUTES.PORTAL.RECORD_UPDATES
    default:
      return null
  }
}

function toNotification(raw: unknown): PatientNotification | null {
  const source = asObject(raw)
  const id = str(source, "id")
  const body = str(source, "body")
  const createdAt = str(source, "createdAt")
  if (!source || !id || !body || !createdAt) return null
  const kind = str(source, "kind") as NotificationKind | null
  const href = notificationHref(str(source, "actionTarget"), str(source, "actionRef"))
  return {
    id,
    kind: kind && KINDS.includes(kind) ? kind : "support",
    body,
    highlights: Array.isArray(source.highlights) ? source.highlights.filter((item): item is string => typeof item === "string" && item.trim() !== "") : [],
    preview: str(source, "preview"),
    actionLabel: href ? (str(source, "actionLabel") ?? "View") : null,
    href,
    isRead: str(source, "readAt") !== null,
    createdAt,
  }
}

export function toNotificationFeed(raw: unknown): NotificationFeed {
  const source = asObject(raw)
  const items = Array.isArray(source?.items)
    ? source.items.map(toNotification).filter((item): item is PatientNotification => item !== null)
    : []
  const count = source?.unreadCount
  return { items, unreadCount: typeof count === "number" && Number.isFinite(count) ? count : items.filter((item) => !item.isRead).length }
}

/** Splits the body so each highlight can be shown in bold */
export function highlightParts(body: string, highlights: string[]): { text: string; bold: boolean }[] {
  const terms = highlights.filter((term) => body.includes(term))
  if (terms.length === 0) return [{ text: body, bold: false }]
  const escaped = terms.map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
  return body
    .split(new RegExp(`(${escaped.join("|")})`))
    .filter(Boolean)
    .map((text) => ({ text, bold: terms.includes(text) }))
}

// ─── Unread count shared by the header bell and the notifications page ──────

let unreadCount = 0
const listeners = new Set<() => void>()

export const unreadStore = {
  get: () => unreadCount,
  set(count: number) {
    const next = Math.max(0, count)
    if (next === unreadCount) return
    unreadCount = next
    listeners.forEach((listener) => listener())
  },
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}
