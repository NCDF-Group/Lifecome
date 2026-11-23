"use client"

import React, { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Bell, Calendar, CheckCheck, ChevronDown, LogOut, MessageSquare, User as UserIcon } from "lucide-react"
import { useAuth } from "@/context/AuthContext"
import { useDismiss } from "@/hooks/useDismiss"
import { useAvatar } from "@/lib/avatar"
import { ROUTES } from "@/lib/constants"
import { formatMessageDay, formatMessageTime } from "@/lib/messaging"
import { formatNotificationAge, unreadStore, type PatientNotification } from "@/lib/notifications"
import { cn } from "@/lib/utils"
import { notificationsService } from "@/services/notifications.service"
import { KIND_STYLES, NotificationText } from "./notifications/shared"
import { Avatar, FOCUS_RING, IconBadge } from "./ui"

/** The service only runs in the UK for now, so this states the region rather than offering a choice. */
export function RegionBadge({ className, fullWidth = false }: { className?: string; fullWidth?: boolean }) {
  return (
    <div
      aria-label="Region: United Kingdom"
      className={cn(
        "flex items-center gap-2 h-10 px-3 rounded-full bg-slate-50 border border-slate-100 text-sm font-semibold text-slate-800",
        fullWidth && "w-full",
        className
      )}
    >
      <Image src="/images/uk-flag.svg" alt="" width={20} height={10} className="h-[10px] w-5 shrink-0" />
      <span>{fullWidth ? "United Kingdom" : "UK"}</span>
    </div>
  )
}

/** How often the bell checks for new notifications while the page is on screen */
const POLL_MS = 30_000
/** The bell shows the latest few; the notifications page has the rest */
const PANEL_LIMIT = 8

/**
 * The bell in the header. It checks for new notifications every 30 seconds while the page is on screen
 * (and on each page change), shows how many are unread, and opens the latest ones in a panel.
 */
export function NotificationsBell() {
  const pathname = usePathname()
  const unread = useSyncExternalStore(unreadStore.subscribe, unreadStore.get, () => 0)
  const [isOpen, setIsOpen] = useState(false)
  const [items, setItems] = useState<PatientNotification[] | null>(null)
  const [loadedAt, setLoadedAt] = useState(0)
  const [loadFailed, setLoadFailed] = useState(false)
  const [isMarkingAll, setIsMarkingAll] = useState(false)
  const [announcement, setAnnouncement] = useState("")
  const lastUnread = useRef<number | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const close = useCallback(() => setIsOpen(false), [])
  useDismiss(containerRef, isOpen, close)

  const refresh = useCallback(() => {
    notificationsService.getFeed().then(
      (feed) => {
        setItems(feed.items)
        setLoadedAt(Date.now())
        setLoadFailed(false)
        // Tell screen reader users when something new arrives between checks
        if (lastUnread.current !== null && feed.unreadCount > lastUnread.current) {
          setAnnouncement(feed.unreadCount === 1 ? "You have a new notification" : `You have ${feed.unreadCount} unread notifications`)
        }
        lastUnread.current = feed.unreadCount
        unreadStore.set(feed.unreadCount)
      },
      // The bell is a courtesy; a failed check keeps the last known list and count
      () => setLoadFailed(true)
    )
  }, [])

  useEffect(() => {
    refresh()
  }, [pathname, refresh])

  useEffect(() => {
    const check = () => {
      if (document.visibilityState === "visible") refresh()
    }
    const timer = window.setInterval(check, POLL_MS)
    document.addEventListener("visibilitychange", check)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener("visibilitychange", check)
    }
  }, [refresh])

  const toggle = () => {
    if (!isOpen) refresh()
    setIsOpen((open) => !open)
  }

  const markRead = (item: PatientNotification) => {
    if (item.isRead) return
    setItems((current) => current?.map((entry) => (entry.id === item.id ? { ...entry, isRead: true } : entry)) ?? null)
    lastUnread.current = Math.max(0, unreadStore.get() - 1)
    unreadStore.set(lastUnread.current)
    // A failed read receipt only means the item shows as unread next time
    notificationsService.markRead(item.id).catch(() => undefined)
  }

  const markAllRead = async () => {
    setIsMarkingAll(true)
    try {
      await notificationsService.markAllRead()
      setItems((current) => current?.map((entry) => ({ ...entry, isRead: true })) ?? null)
      lastUnread.current = 0
      unreadStore.set(0)
    } catch {
      setLoadFailed(true)
    } finally {
      setIsMarkingAll(false)
    }
  }

  const latest = items?.slice(0, PANEL_LIMIT) ?? []
  const badge = unread > 9 ? "9+" : String(unread)

  return (
    <div ref={containerRef} className="sm:relative">
      <button
        type="button"
        onClick={toggle}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={panelId}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        className={cn(
          "relative w-10 h-10 rounded-full bg-slate-50 border border-slate-100 hover:border-slate-200 flex items-center justify-center text-slate-600 hover:text-slate-900 transition-colors shrink-0 cursor-pointer",
          isOpen && "border-slate-200 text-slate-900",
          FOCUS_RING
        )}
      >
        <Bell className="w-5 h-5" />
        {unread > 0 && (
          <span
            aria-hidden
            className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#0062F5] ring-2 ring-white text-[10px] font-bold leading-[18px] text-white text-center"
          >
            {badge}
          </span>
        )}
      </button>
      <span aria-live="polite" className="sr-only">
        {announcement}
      </span>

      {isOpen && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Notifications"
          className="fixed left-4 right-4 top-[4.5rem] z-50 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[24rem] flex flex-col rounded-2xl border border-slate-100 bg-white shadow-lg shadow-slate-900/10 overflow-hidden"
        >
          <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-900">
              Notifications
              {unread > 0 && <span className="ml-2 rounded-full bg-[#EAF2FF] px-2 py-0.5 text-xs font-semibold text-[#0062F5]">{unread} new</span>}
            </h2>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                disabled={isMarkingAll}
                className="flex items-center gap-1.5 text-xs font-semibold text-[#0062F5] hover:underline disabled:opacity-60 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" aria-hidden />
                {isMarkingAll ? "Marking…" : "Mark all as read"}
              </button>
            )}
          </div>

          <div className="max-h-[min(28rem,65vh)] overflow-y-auto overscroll-contain">
            {items === null && !loadFailed && <p className="px-4 py-8 text-center text-sm text-slate-500">Loading your notifications…</p>}
            {loadFailed && (
              <div role="alert" className="px-4 py-3 text-sm text-red-600 flex items-center justify-between gap-3">
                <span>We couldn&apos;t update your notifications.</span>
                <button type="button" onClick={refresh} className="font-semibold text-[#0062F5] hover:underline cursor-pointer">
                  Try again
                </button>
              </div>
            )}
            {items !== null && latest.length === 0 && (
              <div className="px-6 py-10 text-center">
                <Bell className="mx-auto w-6 h-6 text-slate-300" aria-hidden />
                <p className="mt-2 text-sm font-semibold text-slate-800">No notifications yet</p>
                <p className="mt-1 text-xs text-slate-500">Calls, booking changes, replies and results will show here.</p>
              </div>
            )}
            {latest.length > 0 && (
              <ul className="divide-y divide-slate-100">
                {latest.map((item) => (
                  <BellItem
                    key={item.id}
                    item={item}
                    now={loadedAt}
                    onOpen={() => {
                      markRead(item)
                      if (item.href) close()
                    }}
                  />
                ))}
              </ul>
            )}
          </div>

          <Link
            href={ROUTES.PORTAL.NOTIFICATIONS}
            onClick={close}
            className="block border-t border-slate-100 px-4 py-3 text-center text-sm font-semibold text-[#0062F5] hover:bg-slate-50"
          >
            See all notifications
          </Link>
        </div>
      )}
    </div>
  )
}

function BellItem({ item, now, onOpen }: { item: PatientNotification; now: number; onOpen: () => void }) {
  const { icon, tone } = KIND_STYLES[item.kind]
  const when = formatNotificationAge(item.createdAt, now, (iso) => `${formatMessageDay(iso, now)} · ${formatMessageTime(iso)}`)
  const content = (
    <>
      <IconBadge icon={icon} tone={tone} variant="tinted" size="sm" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-slate-700 leading-snug line-clamp-3">
          <NotificationText item={item} />
        </span>
        {item.preview && <span className="mt-1 block text-xs text-slate-500 line-clamp-1">“{item.preview}”</span>}
        <span className="mt-1 flex items-center gap-2 text-xs">
          <time dateTime={item.createdAt} className="text-slate-400">
            {when}
          </time>
          {item.actionLabel && <span className="font-semibold text-[#0062F5]">{item.actionLabel}</span>}
        </span>
      </span>
      {!item.isRead && <span aria-hidden className="mt-1.5 w-2 h-2 rounded-full bg-[#0062F5] shrink-0" />}
    </>
  )
  const rowClass = cn("flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-slate-50", !item.isRead && "bg-[#F7FAFF]")

  return (
    <li>
      {item.href ? (
        <Link href={item.href} onClick={onOpen} className={rowClass}>
          {content}
        </Link>
      ) : (
        <button type="button" onClick={onOpen} className={cn(rowClass, "cursor-pointer")}>
          {content}
        </button>
      )}
    </li>
  )
}

const USER_MENU_LINKS = [
  { label: "Your profile", href: ROUTES.PORTAL.PROFILE, icon: UserIcon },
  { label: "Your visits", href: ROUTES.PORTAL.APPOINTMENTS, icon: Calendar },
  { label: "Messages", href: ROUTES.PORTAL.MESSAGES, icon: MessageSquare },
]

/** The signed-in patient's profile picture, which opens their account menu. */
export function UserMenu() {
  const { user, logout } = useAuth()
  const avatarSrc = useAvatar(user?.id) ?? user?.avatarUrl
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const menuId = useId()
  const close = useCallback(() => setIsOpen(false), [])
  useDismiss(containerRef, isOpen, close)

  // Before the profile is filled in, the API falls back to the email as the name
  const hasName = Boolean(user?.name) && !user?.name.includes("@")
  const displayName = hasName ? user!.name : "Your account"
  const firstName = hasName ? user!.name.split(" ")[0] : null

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={menuId}
        aria-label="Open account menu"
        onClick={() => setIsOpen((open) => !open)}
        className={cn(
          "flex items-center gap-2 h-10 rounded-full p-0.5 sm:pr-2.5 sm:border sm:border-slate-100 sm:bg-slate-50 hover:border-slate-200 transition-colors cursor-pointer",
          FOCUS_RING
        )}
      >
        <Avatar name={hasName ? user!.name : user?.email} src={avatarSrc} size="sm" className="w-9 h-9" />
        {firstName && <span className="hidden md:block max-w-[110px] truncate text-sm font-semibold text-slate-800">{firstName}</span>}
        <ChevronDown className={cn("hidden sm:block w-4 h-4 text-slate-500 transition-transform", isOpen && "rotate-180")} />
      </button>

      {isOpen && (
        <div
          id={menuId}
          role="menu"
          aria-label="Account"
          className="absolute right-0 z-50 mt-2 w-[min(18rem,calc(100vw-2rem))] rounded-2xl border border-slate-100 bg-white p-2 shadow-lg shadow-slate-900/10"
        >
          <div className="flex items-center gap-3 px-3 py-3">
            <Avatar name={hasName ? user!.name : user?.email} src={avatarSrc} size="lg" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">{displayName}</p>
              {user?.email && <p className="text-xs text-slate-500 truncate">{user.email}</p>}
            </div>
          </div>
          <div className="my-1 border-t border-slate-100" />
          {USER_MENU_LINKS.map(({ label, href, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              role="menuitem"
              onClick={close}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900"
            >
              <Icon className="w-4 h-4 text-slate-400" aria-hidden />
              {label}
            </Link>
          ))}
          <div className="my-1 border-t border-slate-100" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close()
              logout()
            }}
            className="w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden />
            Sign out
          </button>
        </div>
      )}
    </div>
  )
}
