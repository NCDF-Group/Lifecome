"use client"

import React, { useLayoutEffect, useState } from "react"
import { ChevronDown, Info } from "lucide-react"
import {
  appearanceStore,
  previewDisplayPreferences,
  reduceMotionStore,
  saveDisplayPreferences,
  textSizeStore,
  type DisplayPreferences,
} from "@/components/common/AccessibilityPreferences"
import { Notice } from "@/components/portal/messages/shared"
import { PageContainer, PageHeader, PRIMARY_BUTTON, SavedNotice, ToggleRow } from "@/components/portal/ui"
import type { Appearance, TextSize } from "@/lib/accessibility"

const APPEARANCES: { value: Appearance; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
]

const TEXT_SIZES: { value: TextSize; label: string }[] = [
  { value: "small", label: "Smaller" },
  { value: "default", label: "Default" },
  { value: "large", label: "Larger" },
]

/** A labelled dropdown laid out like ToggleRow, so the settings read as one list. */
function SelectRow<T extends string>({
  id,
  label,
  description,
  options,
  value,
  onChange,
}: {
  id: string
  label: string
  description: string
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-4">
      <div className="min-w-0">
        <label htmlFor={id} className="block text-[15px] sm:text-base font-semibold text-slate-900 cursor-pointer">
          {label}
        </label>
        <p id={`${id}-description`} className="text-sm text-slate-500">
          {description}
        </p>
      </div>
      <div className="relative shrink-0">
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value as T)}
          aria-describedby={`${id}-description`}
          className="appearance-none w-[124px] rounded-xl border border-slate-200 bg-white py-2.5 pl-3.5 pr-9 text-[15px] font-medium text-slate-900 cursor-pointer focus:outline-none focus:border-[#0062F5] focus:ring-2 focus:ring-blue-100"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" aria-hidden />
      </div>
    </div>
  )
}

export default function AccessibilityPage() {
  const saved: DisplayPreferences = {
    appearance: appearanceStore.useValue(),
    textSize: textSizeStore.useValue(),
    reduceMotion: reduceMotionStore.useValue() === "on",
  }
  const [draft, setDraft] = useState<Partial<DisplayPreferences>>({})
  const [isSaved, setIsSaved] = useState(false)

  const current: DisplayPreferences = { ...saved, ...draft }
  const hasChanges =
    current.appearance !== saved.appearance || current.textSize !== saved.textSize || current.reduceMotion !== saved.reduceMotion

  // Each change shows straight away; leaving without saving goes back to the saved settings
  const { appearance, textSize, reduceMotion } = current
  useLayoutEffect(() => {
    previewDisplayPreferences(hasChanges ? { appearance, textSize, reduceMotion } : null)
  }, [appearance, textSize, reduceMotion, hasChanges])
  useLayoutEffect(() => () => previewDisplayPreferences(null), [])

  const update = (change: Partial<DisplayPreferences>) => {
    setDraft((previous) => ({ ...previous, ...change }))
    setIsSaved(false)
  }

  const handleSave = () => {
    saveDisplayPreferences(current)
    setDraft({})
    setIsSaved(true)
  }

  return (
    <PageContainer narrow className="space-y-6">
      <PageHeader title="Make it yours" description="Adjust the app to suit your needs." />

      <div className="divide-y divide-slate-100 border-y border-slate-100">
        <SelectRow
          id="appearance"
          label="Appearance"
          description="Light, dark, or match your device."
          options={APPEARANCES}
          value={current.appearance}
          onChange={(value) => update({ appearance: value })}
        />
        <SelectRow
          id="text-size"
          label="Text size"
          description="Make the text across the app smaller or larger."
          options={TEXT_SIZES}
          value={current.textSize}
          onChange={(value) => update({ textSize: value })}
        />
        <ToggleRow
          id="reduce-motion"
          label="Reduce motion"
          description="Limit animations and scrolling effects."
          checked={current.reduceMotion}
          onChange={(checked) => update({ reduceMotion: checked })}
        />
      </div>

      <Notice icon={Info}>
        {hasChanges
          ? "You're previewing your changes. Save them to keep them on this device."
          : "LifeCome Health works with keyboard navigation, screen readers and your browser's zoom. These preferences are saved on this device."}
      </Notice>

      {isSaved && !hasChanges && <SavedNotice>Your preferences have been saved.</SavedNotice>}

      <button type="button" onClick={handleSave} className={PRIMARY_BUTTON}>
        Save preferences
      </button>
    </PageContainer>
  )
}
