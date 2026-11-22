"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { CalendarDays, Hospital, Info, Leaf, Video } from "lucide-react"
import { SummaryList, actionButtonClass } from "@/components/portal/appointments/shared"
import { Notice } from "@/components/portal/messages/shared"
import { ErrorState, PageContainer, PageHeader, type ActionItem } from "@/components/portal/ui"
import { getApiErrorMessage } from "@/lib/api-client"
import { ROUTES } from "@/lib/constants"
import { cn } from "@/lib/utils"
import { recordsService } from "@/services/records.service"
import { ServiceRow } from "../services/shared"
import { CheckboxField, FIELD, FIELD_LABEL, SelectField, StepLayout } from "./shared"
import { CARD_GRID } from "@/components/portal/styles"

/** Menopause consultations are booked as a GP appointment with the menopause reason chosen, online or at a branch */
const bookingHref = (discuss?: string, inPerson = false) =>
  `${inPerson ? ROUTES.PORTAL.BOOK_CLINIC_GP : ROUTES.PORTAL.BOOK_ONLINE_GP}?reason=menopause${discuss ? `&discuss=${encodeURIComponent(discuss)}` : ""}`

const OPTIONS: ActionItem[] = [
  { title: "Book an online consultation", description: "Speak to a GP by video about your symptoms", href: bookingHref(), icon: Video, tone: "blue" },
  { title: "Book in person", description: "See a GP at a LifeCome branch", href: bookingHref(undefined, true), icon: Hospital, tone: "blue" },
  { title: "My menopause care plan", description: "Your agreed plan and ongoing reviews", href: ROUTES.PORTAL.MENOPAUSE_CARE_PLAN, icon: Leaf, tone: "blue" },
  {
    title: "Book a review",
    description: "Continue your care with the team",
    href: bookingHref("Menopause treatment review: how my symptoms and any current treatment are going"),
    icon: CalendarDays,
    tone: "blue",
  },
]

export function MenopauseCare() {
  return (
    <PageContainer className="space-y-5">
      <PageHeader
        eyebrow={<span className="text-xs sm:text-[13px] font-bold uppercase tracking-wider text-emerald-700">GP · Menopause care</span>}
        title="Support through menopause"
        description="Personal care for your symptoms, questions and next steps."
      />

      <section aria-labelledby="menopause-start" className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4 sm:p-5">
        <h2 id="menopause-start" className="text-base sm:text-[17px] font-bold text-slate-900">
          Start with a conversation
        </h2>
        <p className="mt-1.5 text-sm sm:text-[15px] text-slate-500 leading-relaxed">
          Complete a short assessment, then book time with a GP to discuss your needs.
        </p>
      </section>

      <Link href={ROUTES.PORTAL.MENOPAUSE_ASSESSMENT} className={actionButtonClass("primary", "justify-center")}>
        Start your assessment
      </Link>

      <ul className={CARD_GRID}>
        {OPTIONS.map((item) => (
          <li key={item.title}>
            <ServiceRow item={item} size="lg" />
          </li>
        ))}
      </ul>

      <Notice icon={Info}>Treatment, including HRT where appropriate, follows an individual clinical assessment. A prescription is not guaranteed.</Notice>
    </PageContainer>
  )
}

// ─── Assessment (3 steps) ────────────────────────────────────────────────────

const TOTAL_STEPS = 3
const ASSESSMENT_PATH = ROUTES.PORTAL.MENOPAUSE_ASSESSMENT
const stepPath = (step: number) => `${ASSESSMENT_PATH}?step=${step}`

const TOPIC_OPTIONS = ["Changes in symptoms", "Sleep and energy", "Periods and cycle changes", "Mood and wellbeing", "Treatment questions"].map((value) => ({
  value,
  label: value,
}))
const IMPACT_OPTIONS = ["A little", "A moderate amount", "A lot"].map((value) => ({ value, label: value }))
const PREVIOUS_CARE_OPTIONS = [
  { value: "No", label: "No" },
  { value: "Yes, I'm having treatment now", label: "Yes, I'm having treatment now" },
  { value: "Yes, in the past", label: "Yes, in the past" },
]
const PRIORITY_MAX = 1000
const MEDICINES_MAX = 1000
const HISTORY_MAX = 2000

interface AssessmentForm {
  topic: string
  priority: string
  impact: string
  previousCare: string
  medicines: string
  history: string
  shareAgreed: boolean
}

const INITIAL_FORM: AssessmentForm = {
  topic: TOPIC_OPTIONS[0].value,
  priority: "",
  impact: IMPACT_OPTIONS[0].value,
  previousCare: PREVIOUS_CARE_OPTIONS[0].value,
  medicines: "",
  history: "",
  shareAgreed: false,
}

/** Step 3 can only be opened once the GP-sharing agreement is given, e.g. not after a refresh clears the form */
const furthestStep = (form: AssessmentForm) => (form.shareAgreed ? 3 : 2)

function TextArea({
  id,
  label,
  optional = false,
  placeholder,
  value,
  max,
  onChange,
}: {
  id: string
  label: string
  optional?: boolean
  placeholder?: string
  value: string
  max: number
  onChange: (value: string) => void
}) {
  return (
    <div>
      <label htmlFor={id} className={FIELD_LABEL}>
        {label}
        {optional && <span className="font-normal text-slate-500"> (optional)</span>}
      </label>
      <textarea
        id={id}
        rows={3}
        maxLength={max}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className={cn(FIELD, "py-3 resize-y placeholder:text-slate-400")}
      />
    </div>
  )
}

export function MenopauseAssessmentForm() {
  const router = useRouter()
  const requestedStep = Number(useSearchParams().get("step")) || 1
  const [form, setForm] = useState(INITIAL_FORM)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const step = Math.max(1, Math.min(requestedStep, furthestStep(form)))
  const update = (changes: Partial<AssessmentForm>) => setForm((current) => ({ ...current, ...changes }))
  // Steps change in the browser, so the answers aren't lost between them
  const goTo = (next: number) => {
    setSaveError(null)
    window.history.pushState(null, "", stepPath(next))
    window.scrollTo(0, 0)
  }

  // Brings the URL back to the step shown, e.g. after a refresh on step 3
  useEffect(() => {
    if (requestedStep !== step) window.history.replaceState(null, "", stepPath(step))
  }, [requestedStep, step])

  const back = step === 1 ? { backHref: ROUTES.PORTAL.MENOPAUSE_CARE } : { backHref: stepPath(step - 1), onBack: () => goTo(step - 1) }

  const handleSave = async (inPerson: boolean) => {
    setSaveError(null)
    setIsSaving(true)
    const priority = form.priority.trim()
    try {
      await recordsService.submitMenopauseAssessment({
        symptoms: { topic: form.topic, impact: form.impact },
        hrtHistory: `Previous menopause care: ${form.previousCare}`,
        ...(form.history.trim() && { medicalHistory: form.history.trim() }),
        ...(form.medicines.trim() && { currentMedications: form.medicines.trim() }),
        ...(priority && { goals: priority }),
      })
      router.push(bookingHref([`Menopause care: ${form.topic}`, priority].filter(Boolean).join(". ").slice(0, 1500), inPerson))
    } catch (cause) {
      setSaveError(getApiErrorMessage(cause, "We couldn't save your assessment. Please try again."))
      setIsSaving(false)
    }
  }

  if (step === 1) {
    return (
      <StepLayout
        step={1}
        totalSteps={TOTAL_STEPS}
        {...back}
        title="Tell us how you’re feeling"
        description="This assessment helps prepare your consultation. It does not provide a diagnosis."
      >
        <SelectField id="menopause-topic" label="Main topic to discuss" value={form.topic} options={TOPIC_OPTIONS} onChange={(topic) => update({ topic })} />
        <TextArea
          id="menopause-priority"
          label="What matters most to you?"
          placeholder="For example, the changes you've noticed and the support you'd like."
          value={form.priority}
          max={PRIORITY_MAX}
          onChange={(priority) => update({ priority })}
        />
        <SelectField id="menopause-impact" label="How much does this affect daily life?" value={form.impact} options={IMPACT_OPTIONS} onChange={(impact) => update({ impact })} />

        <button type="button" onClick={() => goTo(2)} className={actionButtonClass("primary", "justify-center")}>
          Continue
        </button>

        <Notice icon={Info}>
          If you have bleeding after your periods have stopped for 12 months, or bleeding after sex, speak to a GP promptly. If you feel very unwell,{" "}
          <Link href={ROUTES.PORTAL.URGENT_HELP} className="font-semibold text-[#0062F5] underline underline-offset-2">
            get urgent help
          </Link>
          .
        </Notice>
      </StepLayout>
    )
  }

  if (step === 2) {
    return (
      <StepLayout step={2} totalSteps={TOTAL_STEPS} {...back} title="Your health background" description="Share what's relevant. Your GP will go through the details with you.">
        <SelectField
          id="menopause-previous-care"
          label="Have you received menopause care before?"
          value={form.previousCare}
          options={PREVIOUS_CARE_OPTIONS}
          onChange={(previousCare) => update({ previousCare })}
        />
        <TextArea
          id="menopause-medicines"
          label="Current medication or treatment"
          optional
          placeholder="Include HRT and anything you buy yourself, such as supplements."
          value={form.medicines}
          max={MEDICINES_MAX}
          onChange={(medicines) => update({ medicines })}
        />
        <TextArea
          id="menopause-history"
          label="Relevant medical history"
          optional
          placeholder="For example migraines, blood clots, breast cancer or heart disease."
          value={form.history}
          max={HISTORY_MAX}
          onChange={(history) => update({ history })}
        />

        <CheckboxField checked={form.shareAgreed} onChange={(shareAgreed) => update({ shareAgreed })}>
          I agree to share this assessment with my GP.
        </CheckboxField>

        <button type="button" disabled={!form.shareAgreed} onClick={() => goTo(3)} className={actionButtonClass("primary", "justify-center")}>
          Continue
        </button>
      </StepLayout>
    )
  }

  const priority = form.priority.trim()
  return (
    <StepLayout step={3} totalSteps={TOTAL_STEPS} {...back} title="Review your assessment" description="You can change these details before continuing.">
      <SummaryList
        rows={[
          { label: "Main topic", value: form.topic },
          { label: "Daily impact", value: form.impact },
          { label: "Previous care", value: form.previousCare },
        ]}
      />

      {priority && (
        <section aria-labelledby="menopause-priority-review" className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
          <h2 id="menopause-priority-review" className="text-base sm:text-[17px] font-bold text-slate-900">
            Your priority
          </h2>
          <p className="mt-1.5 text-sm sm:text-[15px] text-slate-500 leading-relaxed whitespace-pre-line">{priority}</p>
        </section>
      )}

      {saveError && <ErrorState message={saveError} />}

      <div className="space-y-3">
        <button type="button" onClick={() => handleSave(false)} disabled={isSaving} className={actionButtonClass("primary", "justify-center")}>
          {isSaving ? "Saving…" : "Save and book online"}
        </button>
        <button type="button" onClick={() => handleSave(true)} disabled={isSaving} className={actionButtonClass("outline", "justify-center border-blue-200")}>
          Save and book in person
        </button>
        <button type="button" onClick={() => goTo(1)} disabled={isSaving} className={actionButtonClass("outline", "justify-center border-blue-200")}>
          Edit assessment
        </button>
      </div>
    </StepLayout>
  )
}
 