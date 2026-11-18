"use client"

import React, { useState } from "react"
import { ErrorState, LoadingCards, PageContainer, PageHeader, PRIMARY_BUTTON, SavedNotice, ToggleRow } from "@/components/portal/ui"
import { useResource } from "@/hooks/useResource"
import { getApiErrorMessage } from "@/lib/api-client"
import { preferencesService, type PreferenceKey, type Preferences } from "@/services/preferences.service"

const fetchPreferences = () => preferencesService.get()

const UPDATES: { key: PreferenceKey; label: string; description: string }[] = [
  { key: "appointmentReminders", label: "Appointment reminders", description: "Reminders for GP, care, wellbeing and test visits." },
  { key: "teamMessages", label: "Messages from your team", description: "Know when you receive a new message." },
  { key: "orderUpdates", label: "Order updates", description: "Delivery and shop order progress." },
  { key: "policyUpdates", label: "Policy updates", description: "Insurance documentation and renewals." },
]

/** Profile > Notifications: which updates the patient is emailed about */
export default function NotificationSettingsPage() {
  const saved = useResource<Preferences>("mine", fetchPreferences, "We couldn't load your notification settings.")
  const [draft, setDraft] = useState<Partial<Preferences>>({})
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [isSaved, setIsSaved] = useState(false)

  const value = (key: PreferenceKey) => draft[key] ?? saved.data?.[key] ?? false
  const changes = Object.fromEntries(Object.entries(draft).filter(([key, checked]) => saved.data?.[key as PreferenceKey] !== checked))

  const handleSave = async () => {
    setSaveError(null)
    if (Object.keys(changes).length === 0) {
      setIsSaved(true)
      return
    }
    setIsSaving(true)
    try {
      await preferencesService.update(changes)
      setDraft({})
      setIsSaved(true)
      saved.reload()
    } catch (cause) {
      setSaveError(getApiErrorMessage(cause, "We couldn't save your preferences. Please try again."))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <PageContainer narrow className="space-y-6">
      <PageHeader title="Stay informed" description="Choose the updates you want to receive." />

      {saved.isLoading && <LoadingCards count={1} label="Loading your notification settings" />}
      {saved.error && <ErrorState message={saved.error} onRetry={saved.reload} />}

      {saved.data && (
        <div className="divide-y divide-slate-100">
          {UPDATES.map(({ key, label, description }) => (
            <ToggleRow
              key={key}
              id={`notify-${key}`}
              label={label}
              description={description}
              checked={value(key)}
              disabled={isSaving}
              onChange={(checked) => {
                setDraft((current) => ({ ...current, [key]: checked }))
                setIsSaved(false)
              }}
            />
          ))}
        </div>
      )}

      <p className="text-sm text-slate-500">
        Updates are sent to the email address on your account. They never include clinical details. Sign in to see those.
      </p>

      {isSaved && <SavedNotice>Your preferences have been saved.</SavedNotice>}
      {saveError && <ErrorState message={saveError} />}

      <button type="button" onClick={handleSave} disabled={!saved.data || isSaving} className={PRIMARY_BUTTON}>
        {isSaving ? "Saving…" : "Save preferences"}
      </button>
    </PageContainer>
  )
}
