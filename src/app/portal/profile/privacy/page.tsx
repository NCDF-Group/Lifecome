"use client"

import React, { useState } from "react"
import { FileText } from "lucide-react"
import { ActionRow, ErrorState, LoadingCards, PageContainer, PageHeader, PRIMARY_BUTTON, SavedNotice, ToggleRow } from "@/components/portal/ui"
import { useResource } from "@/hooks/useResource"
import { getApiErrorMessage } from "@/lib/api-client"
import { PRIVACY_NOTICE_VERSION, ROUTES } from "@/lib/constants"
import { consentService, type ConsentRecord } from "@/services/consent.service"

const fetchConsents = () => consentService.getMine()

export default function PrivacyPage() {
  const consents = useResource<ConsentRecord[]>("mine", fetchConsents, "We couldn't load your privacy choices.")
  const [draft, setDraft] = useState<boolean | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [isSaved, setIsSaved] = useState(false)

  const activeSharing = consents.data?.find((consent) => consent.consentType === "record_sharing" && consent.isActive) ?? null
  const saved = Boolean(activeSharing)
  const shareWithTeam = draft ?? saved
  const hasChanges = consents.data !== null && shareWithTeam !== saved

  const handleSave = async () => {
    if (!hasChanges) {
      setIsSaved(true)
      return
    }
    setSaveError(null)
    setIsSaving(true)
    try {
      if (shareWithTeam) await consentService.grant("record_sharing", PRIVACY_NOTICE_VERSION)
      else if (activeSharing) await consentService.revoke(activeSharing.id)
      setDraft(null)
      setIsSaved(true)
      consents.reload()
    } catch (cause) {
      setSaveError(getApiErrorMessage(cause, "We couldn't save your preferences. Please try again."))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <PageContainer narrow className="space-y-6">
      <PageHeader title="Privacy & permissions" description="Choose how your information is used." />

      {consents.isLoading && <LoadingCards count={1} label="Loading your privacy choices" />}
      {consents.error && <ErrorState message={consents.error} onRetry={consents.reload} />}

      {consents.data && (
        <div className="divide-y divide-slate-100">
          <ToggleRow
            id="share-care-team"
            label="Share across my care team"
            description="Allow relevant care professionals to see shared information."
            checked={shareWithTeam}
            disabled={isSaving}
            onChange={(checked) => {
              setDraft(checked)
              setIsSaved(false)
            }}
          />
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

      <button type="button" onClick={handleSave} disabled={!consents.data || isSaving} className={PRIMARY_BUTTON}>
        {isSaving ? "Saving…" : "Save preferences"}
      </button>
    </PageContainer>
  )
}
