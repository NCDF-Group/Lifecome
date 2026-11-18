"use client"

import React, { useState } from "react"
import { FileText } from "lucide-react"
import { ActionRow, ErrorState, LoadingCards, PageContainer, PageHeader, PRIMARY_BUTTON, SavedNotice, ToggleRow } from "@/components/portal/ui"
import { useResource } from "@/hooks/useResource"
import { getApiErrorMessage } from "@/lib/api-client"
import { PRIVACY_NOTICE_VERSION, ROUTES } from "@/lib/constants"
import { consentService, type ConsentRecord } from "@/services/consent.service"
import { preferencesService, type Preferences } from "@/services/preferences.service"

const fetchConsents = () => consentService.getMine()
const fetchPreferences = () => preferencesService.get()

type OptionalUse = "personalisedSuggestions" | "productUpdates"

// Optional uses of the patient's information; both start off until the patient turns them on
const OPTIONAL_USES: { key: OptionalUse; label: string; description: string }[] = [
  { key: "personalisedSuggestions", label: "Personalised wellbeing suggestions", description: "Use activity in the app to tailor suggestions." },
  { key: "productUpdates", label: "Product updates", description: "Receive optional service and product news." },
]

export default function PrivacyPage() {
  const consents = useResource<ConsentRecord[]>("mine", fetchConsents, "We couldn't load your privacy choices.")
  const preferences = useResource<Preferences>("mine", fetchPreferences, "We couldn't load your privacy choices.")
  const [sharingDraft, setSharingDraft] = useState<boolean | null>(null)
  const [usesDraft, setUsesDraft] = useState<Partial<Record<OptionalUse, boolean>>>({})
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [isSaved, setIsSaved] = useState(false)

  const activeSharing = consents.data?.find((consent) => consent.consentType === "record_sharing" && consent.isActive) ?? null
  const savedSharing = Boolean(activeSharing)
  const shareWithTeam = sharingDraft ?? savedSharing
  const sharingChanged = consents.data !== null && shareWithTeam !== savedSharing
  const optionalUseValue = (key: OptionalUse) => usesDraft[key] ?? preferences.data?.[key] ?? false
  const usesChanges = Object.fromEntries(Object.entries(usesDraft).filter(([key, checked]) => preferences.data?.[key as OptionalUse] !== checked))

  const isLoaded = consents.data !== null && preferences.data !== null
  const loadError = consents.error ?? preferences.error

  const handleSave = async () => {
    setSaveError(null)
    if (!sharingChanged && Object.keys(usesChanges).length === 0) {
      setIsSaved(true)
      return
    }
    setIsSaving(true)
    try {
      if (sharingChanged) {
        if (shareWithTeam) await consentService.grant("record_sharing", PRIVACY_NOTICE_VERSION)
        else if (activeSharing) await consentService.revoke(activeSharing.id)
        setSharingDraft(null)
        consents.reload()
      }
      if (Object.keys(usesChanges).length > 0) {
        await preferencesService.update(usesChanges)
        setUsesDraft({})
        preferences.reload()
      }
      setIsSaved(true)
    } catch (cause) {
      setSaveError(getApiErrorMessage(cause, "We couldn't save your preferences. Please try again."))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <PageContainer narrow className="space-y-6">
      <PageHeader title="Privacy & permissions" description="Choose how your information is used." />

      {(consents.isLoading || preferences.isLoading) && <LoadingCards count={1} label="Loading your privacy choices" />}
      {loadError && (
        <ErrorState
          message={loadError}
          onRetry={() => {
            if (consents.error) consents.reload()
            if (preferences.error) preferences.reload()
          }}
        />
      )}

      {isLoaded && (
        <div className="divide-y divide-slate-100">
          <ToggleRow
            id="share-care-team"
            label="Share across my care team"
            description="Allow relevant care professionals to see shared information."
            checked={shareWithTeam}
            disabled={isSaving}
            onChange={(checked) => {
              setSharingDraft(checked)
              setIsSaved(false)
            }}
          />
          {OPTIONAL_USES.map(({ key, label, description }) => (
            <ToggleRow
              key={key}
              id={`privacy-${key}`}
              label={label}
              description={description}
              checked={optionalUseValue(key)}
              disabled={isSaving}
              onChange={(checked) => {
                setUsesDraft((current) => ({ ...current, [key]: checked }))
                setIsSaved(false)
              }}
            />
          ))}
        </div>
      )}

      <ActionRow
        iconVariant="circle"
        item={{
          title: "Read the privacy notice",
          description: "How we collect, use and protect your information",
          href: ROUTES.PRIVACY,
          icon: FileText,
          tone: "blue",
        }}
      />

      {isSaved && <SavedNotice>Your preferences have been saved.</SavedNotice>}
      {saveError && <ErrorState message={saveError} />}

      <button type="button" onClick={handleSave} disabled={!isLoaded || isSaving} className={PRIMARY_BUTTON}>
        {isSaving ? "Saving…" : "Save preferences"}
      </button>
    </PageContainer>
  )
}
