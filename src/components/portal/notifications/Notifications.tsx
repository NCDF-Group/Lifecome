"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Bell, CalendarCheck, CheckCheck, ClipboardList, MessageSquareText, type LucideIcon } from "lucide-react"
import { actionButtonClass } from "@/components/portal/appointments/shared"
import { EmptyState, ErrorState, IconBadge, LoadingCards, PageContainer, PageHeader } from "@/components/portal/ui"
import { useResource } from "@/hooks/useResource"
import { getApiErrorMessage } from "@/lib/api-client"
import { formatMessageDay, formatMessageTime } from "@/lib/messaging"
import { highlightParts, unreadStore, type NotificationKind, type PatientNotification } from "@/lib/notifications"
import { cn } from "@/lib/utils"
import { notificationsService } from "@/services/notifications.service"

const fetchFeed = () => notificationsService.getFeed()

const KIND_ICONS: Record<NotificationKind, LucideIcon> = {
  booking: CalendarCheck,
  message: MessageSquareText,
  support: MessageSquareText,
  record: ClipboardList,
}

export function Notifications() {
  const feed = useResource("feed", fetchFeed, "We couldn't load your notifications.")
  // Read locally as soon as the patient acts, so the list doesn't wait for a reload
  const [readIds, setReadIds] = useState<Set<string>>(() => new Set())
  const [allRead, setAllRead] = useState(false)
  const [isMarkingAll, setIsMarkingAll] = useState(false)
  const [markError, setMarkError] = useState<string | null>(null)

  const items = (feed.data?.items ?? []).map((item) => (allRead || readIds.has(item.id) ? { ...item, isRead: true } : item))
  const unread = items.filter((item) => !item.isRead).length

  useEffect(() => {
    if (feed.data) unreadStore.set(unread)
  }, [feed.data, unread])

  const markRead = (item: PatientNotification) => {
    if (item.isRead) return
    setReadIds((current) => new Set(current).add(item.id))
    // A failed read receipt only means the item shows as unread next time
    notificationsService.markRead(item.id).catch(() => undefined)
  }

  const markAllRead = async () => {
    setMarkError(null)
    setIsMarkingAll(true)
    try {
      await notificationsService.markAllRead()
      setAllRead(true)
    } catch (cause) {
      setMarkError(getApiErrorMessage(cause, "We couldn't mark your notifications as read."))
    } finally {
      setIsMarkingAll(false)
    }
  }

  return (
    <PageContainer narrow className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageHeader title="Notifications" description="Updates about your bookings, messages and records." />
        {unread > 0 && (
          <button type="button" onClick={markAllRead} disabled={isMarkingAll} className={actionButtonClass("soft", "w-auto min-h-[40px] gap-2 py-2 text-sm sm:text-sm")}>
            <CheckCheck className="w-4 h-4" aria-hidden />
            {isMarkingAll ? "Marking as read…" : "Mark all as read"}
          </button>
        )}
      </div>

      {markError && <p role="alert" className="text-sm text-red-600">{markError}</p>}
      {feed.error && <ErrorState message={feed.error} onRetry={feed.reload} />}
      {feed.isLoading && <LoadingCards count={3} label="Loading your notifications" />}

      {feed.data && items.length === 0 && (
        <EmptyState icon={Bell} title="No notifications yet" description="When a booking changes or your care team replies, you'll see it here." />
      )}

      {items.length > 0 && (
        <ul className="space-y-3" aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}>
          {items.map((item) => (
            <NotificationRow key={item.id} item={item} now={feed.loadedAt ?? 0} onOpen={() => markRead(item)} />
          ))}
        </ul>
      )}
    </PageContainer>
  )
}

function NotificationRow({ item, now, onOpen }: { item: PatientNotification; now: number; onOpen: () => void }) {
  return (
    <li className={cn("flex items-start gap-3.5 rounded-2xl border bg-white p-4", item.isRead ? "border-slate-200" : "border-[#BFD5FB] bg-[#F7FAFF]")}>
      <IconBadge icon={KIND_ICONS[item.kind]} tone="blue" variant="tinted" />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed">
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
          </p>
          {!item.isRead && <span aria-hidden className="mt-1.5 w-2 h-2 rounded-full bg-[#0062F5] shrink-0" />}
        </div>
        {item.preview && (
          <p className="mt-2 rounded-xl bg-slate-50 border border-slate-100 px-3 py-2 text-sm text-slate-600 line-clamp-3">{item.preview}</p>
        )}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <time dateTime={item.createdAt} className="text-xs text-slate-400">
            {now ? `${formatMessageDay(item.createdAt, now)} · ${formatMessageTime(item.createdAt)}` : formatMessageTime(item.createdAt)}
          </time>
          {item.href ? (
            <Link href={item.href} onClick={onOpen} className="text-sm font-semibold text-[#0062F5] hover:underline">
              {item.actionLabel}
            </Link>
          ) : (
            !item.isRead && (
              <button type="button" onClick={onOpen} className="text-sm font-semibold text-[#0062F5] hover:underline cursor-pointer">
                Mark as read
              </button>
            )
          )}
        </div>
      </div>
    </li>
  )
}
