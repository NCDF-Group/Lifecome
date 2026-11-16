"use client"

import React, { useState } from "react"
import Link from "next/link"
import { Star } from "lucide-react"
import { actionButtonClass } from "@/components/portal/appointments/shared"
import { ServiceRow } from "@/components/portal/services/shared"
import { ErrorState, LoadingCards, PageContainer, PageHeader, TONES } from "@/components/portal/ui"
import { useWellbeingPlan } from "@/hooks/useWellbeingSession"
import { getApiErrorMessage } from "@/lib/api-client"
import { formatShortDate } from "@/lib/appointments"
import { cn } from "@/lib/utils"
import { CHECK_IN_SCALE, WELLBEING_CHECK_IN_PATH, WELLBEING_MESSAGE_PATH, wellbeingPath } from "@/lib/wellbeing"
import { wellbeingService, type WellbeingPlanSummary } from "@/services/wellbeing.service"

const GOAL_MIN = 3
const GOAL_MAX = 200

/** Sets the plan's goal: the first save creates the plan and its steps */
function GoalForm({ initialGoal, onSaved, onCancel }: { initialGoal: string; onSaved: () => void; onCancel?: () => void }) {
  const [goal, setGoal] = useState(initialGoal)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const isValid = goal.trim().length >= GOAL_MIN

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!isValid) return
    setSaveError(null)
    setIsSaving(true)
    try {
      await wellbeingService.savePlan(goal.trim())
      onSaved()
    } catch (cause) {
      setSaveError(getApiErrorMessage(cause, "We couldn't save your goal. Please try again."))
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-2 space-y-3">
      <label htmlFor="plan-goal" className="sr-only">
        Your goal
      </label>
      <textarea
        id="plan-goal"
        value={goal}
        onChange={(event) => setGoal(event.target.value)}
        maxLength={GOAL_MAX}
        rows={2}
        placeholder="What would you like to work on?"
        className="block w-full resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-[15px] leading-snug text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-[#0062F5] focus:ring-2 focus:ring-blue-100"
      />
      {saveError && <ErrorState message={saveError} />}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={!isValid || isSaving} className={actionButtonClass("primary", "justify-center")}>
          {isSaving ? "Saving…" : "Save my goal"}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded-lg px-3 py-2 text-sm font-semibold text-[#0062F5] hover:underline">
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}

function PlanSteps({ steps, onChanged }: { steps: NonNullable<WellbeingPlanSummary["plan"]>["steps"]; onChanged: () => void }) {
  const [savingId, setSavingId] = useState<string | null>(null)
  const [stepError, setStepError] = useState<string | null>(null)

  const toggle = async (stepId: string, completed: boolean) => {
    setStepError(null)
    setSavingId(stepId)
    try {
      await wellbeingService.updateStep(stepId, completed)
      onChanged()
    } catch (cause) {
      setStepError(getApiErrorMessage(cause, "We couldn't update this step. Please try again."))
    } finally {
      setSavingId(null)
    }
  }

  return (
    <fieldset className="space-y-3">
      <legend className="mb-3 text-[17px] font-bold text-slate-900">Your steps this week</legend>
      <ul className="space-y-3">
        {steps.map((step) => (
          <li key={step.id}>
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(step.completedAt)}
                disabled={savingId === step.id}
                onChange={(event) => toggle(step.id, event.target.checked)}
                className="w-5 h-5 mt-px shrink-0 rounded accent-emerald-600 cursor-pointer"
              />
              <span className="min-w-0">
                <span className={cn("block text-[15px] font-semibold leading-snug", step.completedAt ? "text-slate-500 line-through" : "text-slate-900")}>
                  {step.title}
                </span>
                <span className="block text-sm text-slate-500 leading-snug">{step.description}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      {stepError && <ErrorState message={stepError} />}
    </fieldset>
  )
}

export default function WellbeingPlanPage() {
  const { data, error, isLoading, reload } = useWellbeingPlan()
  const [isEditingGoal, setIsEditingGoal] = useState(false)
  const plan = data?.plan ?? null
  const checkIn = data?.latestCheckIn ?? null

  return (
    <PageContainer className="space-y-5 sm:space-y-5">
      <PageHeader title="Your wellbeing plan" description="Small, practical steps for your week." />

      {isLoading && !data && <LoadingCards count={2} label="Loading your plan" />}
      {error && <ErrorState message={error} onRetry={reload} />}

      {data && (
        <>
          <section aria-labelledby="plan-focus" className={cn("border rounded-2xl p-4 sm:p-5", TONES.green.card)}>
            <div className="flex items-start justify-between gap-3">
              <h2 id="plan-focus" className="text-[17px] font-bold text-slate-900">
                Your focus
              </h2>
              {plan && !isEditingGoal && (
                <button type="button" onClick={() => setIsEditingGoal(true)} className="shrink-0 rounded-md text-sm font-semibold text-[#0062F5] hover:underline">
                  Change
                </button>
              )}
            </div>
            {plan && !isEditingGoal ? (
              <p className="mt-1.5 text-sm sm:text-[15px] text-slate-600">{plan.goal}</p>
            ) : (
              <>
                {!plan && <p className="mt-1.5 text-sm sm:text-[15px] text-slate-600">Set one goal to start your plan. You can change it at any time.</p>}
                <GoalForm
                  initialGoal={plan?.goal ?? ""}
                  onSaved={() => {
                    setIsEditingGoal(false)
                    reload()
                  }}
                  onCancel={plan ? () => setIsEditingGoal(false) : undefined}
                />
              </>
            )}
          </section>

          {plan && plan.steps.length > 0 && <PlanSteps steps={plan.steps} onChanged={reload} />}

          <ServiceRow
            size="lg"
            item={{
              title: "My weekly check-in",
              description: checkIn
                ? `${checkIn.rating} of ${CHECK_IN_SCALE} · ${formatShortDate(checkIn.createdAt)}${checkIn.reviewedAt ? " · read by the team" : ""}`
                : "Not completed yet",
              href: WELLBEING_CHECK_IN_PATH,
              icon: Star,
              tone: "blue",
            }}
          />
        </>
      )}

      <div className="space-y-3">
        <Link href={wellbeingPath("lifestyle-coaching", "practitioner")} className={actionButtonClass("primary", "justify-center")}>
          Book your next session
        </Link>
        <Link href={WELLBEING_MESSAGE_PATH} className={actionButtonClass("outline", "justify-center border-blue-200 text-[#0062F5]")}>
          Message your practitioner
        </Link>
      </div>
    </PageContainer>
  )
}
