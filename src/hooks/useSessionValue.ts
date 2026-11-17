"use client"

import { useSyncExternalStore } from "react"

const noopSubscribe = () => () => {}

/**
 * A value this tab saved in sessionStorage, such as the email a code was sent to. The server can't
 * see the tab's storage, so it renders "" and the browser fills the value in as it hydrates.
 */
export function useSessionValue(key: string): string {
  return useSyncExternalStore(
    noopSubscribe,
    () => {
      try {
        return sessionStorage.getItem(key) || ""
      } catch {
        // Storage blocked; behave as if nothing was saved
        return ""
      }
    },
    () => ""
  )
}
