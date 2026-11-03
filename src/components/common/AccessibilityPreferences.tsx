"use client"

import { useLayoutEffect } from "react"
import {
  APPEARANCE_KEY,
  DARK_QUERY,
  REDUCE_MOTION_ATTRIBUTE,
  REDUCE_MOTION_KEY,
  TEXT_SIZE_ATTRIBUTE,
  TEXT_SIZE_KEY,
  THEME_ATTRIBUTE,
  type Appearance,
  type TextSize,
} from "@/lib/accessibility"
import { createLocalStore } from "@/lib/local-store"

type OnOff = "on" | "off"
const isOnOff = (value: string): value is OnOff => value === "on" || value === "off"
const isAppearance = (value: string): value is Appearance => value === "light" || value === "dark" || value === "system"
const isTextSize = (value: string): value is TextSize => value === "small" || value === "default" || value === "large"

export const appearanceStore = createLocalStore<Appearance>(APPEARANCE_KEY, isAppearance, "light")
export const textSizeStore = createLocalStore<TextSize>(TEXT_SIZE_KEY, isTextSize, "default")
export const reduceMotionStore = createLocalStore<OnOff>(REDUCE_MOTION_KEY, isOnOff, "off")

export interface DisplayPreferences {
  appearance: Appearance
  textSize: TextSize
  reduceMotion: boolean
}

function readStored<T extends string>(key: string, isValid: (value: string) => value is T, fallback: T): T {
  try {
    const value = window.localStorage.getItem(key)
    return value !== null && isValid(value) ? value : fallback
  } catch {
    return fallback
  }
}

// Storage is read directly because the stores report their fallback during hydration
const readSaved = (): DisplayPreferences => ({
  appearance: readStored(APPEARANCE_KEY, isAppearance, "light"),
  textSize: readStored(TEXT_SIZE_KEY, isTextSize, "default"),
  reduceMotion: readStored(REDUCE_MOTION_KEY, isOnOff, "off") === "on",
})

/** Unsaved choices on the settings page, shown straight away so people can try them. */
let preview: DisplayPreferences | null = null

function apply() {
  const { appearance, textSize, reduceMotion } = preview ?? readSaved()
  const root = document.documentElement
  const dark = appearance === "dark" || (appearance === "system" && window.matchMedia(DARK_QUERY).matches)
  root.setAttribute(THEME_ATTRIBUTE, dark ? "dark" : "light")
  if (textSize === "default") root.removeAttribute(TEXT_SIZE_ATTRIBUTE)
  else root.setAttribute(TEXT_SIZE_ATTRIBUTE, textSize)
  if (reduceMotion) root.setAttribute(REDUCE_MOTION_ATTRIBUTE, "")
  else root.removeAttribute(REDUCE_MOTION_ATTRIBUTE)
}

/** Shows `preferences` without saving them; `null` goes back to the saved ones. */
export function previewDisplayPreferences(preferences: DisplayPreferences | null) {
  preview = preferences
  apply()
}

export function saveDisplayPreferences({ appearance, textSize, reduceMotion }: DisplayPreferences) {
  appearanceStore.set(appearance)
  textSizeStore.set(textSize)
  reduceMotionStore.set(reduceMotion ? "on" : "off")
  apply()
}

/**
 * Keeps <html> in step with the saved preferences: after saving, after a change in another
 * tab, when the device switches between light and dark (for "System"), and after React's
 * development remount, which clears the attributes the inline script set.
 */
export function AccessibilityPreferences() {
  const appearance = appearanceStore.useValue()
  const textSize = textSizeStore.useValue()
  const reduceMotion = reduceMotionStore.useValue()

  useLayoutEffect(apply, [appearance, textSize, reduceMotion])

  useLayoutEffect(() => {
    const query = window.matchMedia(DARK_QUERY)
    query.addEventListener("change", apply)
    return () => query.removeEventListener("change", apply)
  }, [])

  return null
}
