"use client"

import React, { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Check, ChevronRight, ClipboardList, Clock, FileText, Info } from "lucide-react"
import { SummaryList, actionButtonClass } from "@/components/portal/appointments/shared"
import { FIELD, FIELD_LABEL, SelectField } from "@/components/portal/booking/shared"
import { Notice } from "@/components/portal/messages/shared"
import { EmptyState, ErrorState, LoadingCards, PageColumns, PageContainer, PageHeader, SidePanel, StatusChip, type ChipTone } from "@/components/portal/ui"
import { useResource } from "@/hooks/useResource"
import { getApiErrorMessage } from "@/lib/api-client"
import { formatLongDate, formatTime } from "@/lib/appointments"
import { ROUTES } from "@/lib/constants"
import { MESSAGE_MAX_LENGTH } from "@/lib/messaging"
import { STATUS_LABELS, TEST_STAGES, checkName, currentStage, isOpen, testPath, type TestOrder } from "@/lib/labTests"
import { cn } from "@/lib/utils"
import { labTestsService } from "@/services/labTests.service"
import { messagingService } from "@/services/messaging.service"
import { ServiceRow } from "../shared"
import { CARD_GRID } from "@/components/portal/styles"

const testHref = (id: string) => testPath(id)
const resultsHref = (id: string) => testPath(id, "results")

/** Questions about a test or result go to the GP care team, who order and review tests */
const clinicalTeamHref = (order: TestOrder, subject: string) =>
  `${ROUTES.PORTAL.NEW_MESSAGE}?team=gp&topic=clinical_query&subject=${encodeURIComponent(`${subject}: ${checkName(order)} (${order.reference})`)}`

const fetchTests = () => labTestsService.getMyTests()
const fetchTest = (id: string) => labTestsService.getTest(id)

const TONES: Record<TestOrder["status"], ChipTone> = {
  appointment_arranged: "blue",
  sample_collected: "blue",
  laboratory_processing: "blue",
  clinical_review: "blue",
  results_available: "green",
  repeat_sample_needed: "amber",
  cancelled: "grey",
}

type StageState = "done" | "current" | "upcoming"

function Tracker({ order }: { order: TestOrder }) {
  const stage = currentStage(order.status)
  return (
    <ol aria-label="Test progress" className="space-y-0">
      {TEST_STAGES.map((item, index) => {
        const state: StageState = stage === -1 ? "upcoming" : index < stage ? "done" : index === stage ? "current" : "upcoming"
        const last = index === TEST_STAGES.length - 1
        const description =
          index === 0 && order.status === "repeat_sample_needed"
            ? "A new sample is needed. Your clinical team will arrange it with you."
            : index === 0 && order.appointmentAt
              ? `${formatLongDate(order.appointmentAt)} at ${formatTime(order.appointmentAt)} · ${item.description.toLowerCase()}`
              : item.description
        return (
          <li key={item.title} className="relative flex gap-4 pb-6 last:pb-0">
            {!last && <span aria-hidden className="absolute left-[7px] top-4 bottom-0 w-0.5 bg-slate-200" />}
            <span
              aria-hidden
              className={cn(
                "relative mt-1 w-4 h-4 shrink-0 rounded-full",
                state === "done" && "bg-emerald-600",
                state === "current" && "bg-[#0062F5] ring-4 ring-blue-100",
                state === "upcoming" && "bg-slate-200",
              )}
            />
            <div className="min-w-0">
              <p className={cn("text-[15px] font-semibold", state === "upcoming" ? "text-slate-500" : "text-slate-900")}>
                {item.title}
                <span className="sr-only">{state === "done" ? ", complete" : state === "current" ? ", in progress" : ", not started"}</span>
              </p>
              <p className="text-sm text-slate-500">{description}</p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

function TestProgress({ order }: { order: TestOrder }) {
  return (
    <PageColumns
      aside={
        <SidePanel title="Your next steps">
          <TestActions order={order} />
        </SidePanel>
      }
    >
      <div className="space-y-4">
        <div>
          <p className="text-base font-bold text-slate-900">{checkName(order)}</p>
          <p className="text-sm text-slate-500">Reference {order.reference}</p>
        </div>
        <StatusChip tone={TONES[order.status]}>{STATUS_LABELS[order.status]}</StatusChip>
      </div>
      {order.status === "cancelled" ? <Notice icon={Info}>This test was cancelled.</Notice> : <Tracker order={order} />}
    </PageColumns>
  )
}

function TestActions({ order }: { order: TestOrder }) {
  return (
    <div className="space-y-3">
      {order.delayNote && isOpen(order) && (
        <Link href={testPath(order.id, "delayed")} className={actionButtonClass("soft", "justify-start")}>
          <Clock className="w-5 h-5 shrink-0 text-amber-600" aria-hidden />
          <span className="flex-1 text-left">Your result is taking longer</span>
          <ChevronRight className="w-5 h-5 shrink-0 text-slate-400" aria-hidden />
        </Link>
      )}
      {order.status === "results_available" && (
        <Link href={resultsHref(order.id)} className={actionButtonClass("primary", "justify-center")}>
          View your results
        </Link>
      )}
      {(order.status === "appointment_arranged" || order.status === "repeat_sample_needed") && (
        <Link href={testPath(order.id, "prepare")} className={actionButtonClass("primary", "justify-center")}>
          Prepare for your visit
        </Link>
      )}
      <Link href={clinicalTeamHref(order, "A question about my test")} className={actionButtonClass("outline", "justify-center border-blue-200")}>
        Message the clinical team
      </Link>
    </div>
  )
}

function LoadState({ resource, label }: { resource: { isLoading: boolean; error: string | null; reload: () => void }; label: string }) {
  return (
    <>
      {resource.isLoading && <LoadingCards count={3} label={label} />}
      {resource.error && <ErrorState message={resource.error} onRetry={resource.reload} />}
    </>
  )
}

export function MyTests() {
  const tests = useResource("tests", fetchTests, "We couldn't load your tests.")
  const all = tests.data ?? []
  // The test to follow: the newest still in progress, otherwise the newest
  const current = all.find(isOpen) ?? all[0] ?? null
  const others = all.filter((order) => order.id !== current?.id)

  return (
    <PageContainer className="space-y-5">
      <PageHeader title="My tests & results" description="Follow each test from sample to reviewed result." />
      <LoadState resource={tests} label="Loading your tests" />

      {tests.data && !current && (
        <EmptyState
          icon={ClipboardList}
          title="No tests yet"
          description="Tests your clinical team arranges for you appear here, with each step until your results are ready."
          action={
            <Link href={ROUTES.PORTAL.TESTS} className={actionButtonClass("primary", "justify-center px-5")}>
              Explore health checks
            </Link>
          }
        />
      )}

      {current && <TestProgress order={current} />}

      {others.length > 0 && (
        <section aria-labelledby="other-tests" className="space-y-2.5 pt-2">
          <h2 id="other-tests" className="text-base font-bold text-slate-900">
            Your other tests
          </h2>
          <ul className={CARD_GRID}>
            {others.map((order) => (
              <li key={order.id}>
                <ServiceRow
                  size="lg"
                  item={{ title: checkName(order), description: `${STATUS_LABELS[order.status]} · ${order.reference}`, href: testHref(order.id), icon: FileText, tone: "blue" }}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    </PageContainer>
  )
}

export function TestDetail({ id }: { id: string }) {
  const test = useResource(id, fetchTest, "We couldn't load this test.")
  return (
    <PageContainer className="space-y-5">
      <PageHeader title="Your test" description="Follow it from sample to reviewed result." />
      <LoadState resource={test} label="Loading your test" />
      {test.data && <TestProgress order={test.data} />}
    </PageContainer>
  )
}

// ─── Delayed result ──────────────────────────────────────────────────────────

/** Shown when the clinic has added a delay note to a test that's still in progress */
export function TestDelayed({ id }: { id: string }) {
  const test = useResource(id, fetchTest, "We couldn't load your test.")
  const order = test.data
  const delayed = order ? Boolean(order.delayNote) && isOpen(order) : false

  return (
    <PageContainer className="space-y-5">
      {!order && <LoadState resource={test} label="Loading your test" />}

      {order && !delayed && (
        <>
          <PageHeader title={checkName(order)} description={`Reference ${order.reference}`} />
          <Notice icon={Info}>There&rsquo;s no delay on this test. Follow its progress in your tracker.</Notice>
          <Link href={testHref(order.id)} className={actionButtonClass("primary", "justify-center")}>
            Follow your test
          </Link>
        </>
      )}

      {order && delayed && (
        <>
          <PageHeader title="Your result is taking longer" description={`${checkName(order)} · Reference ${order.reference}`} />

          <PageColumns
            aside={
              <SidePanel title="Your next steps">
                <div className="space-y-3">
                  <Link href={clinicalTeamHref(order, "A question about my delayed result")} className={actionButtonClass("primary", "justify-center")}>
                    Ask the clinical team
                  </Link>
                  <Link href={testHref(order.id)} className={actionButtonClass("outline", "justify-center border-blue-200")}>
                    Back to tracker
                  </Link>
                </div>
              </SidePanel>
            }
          >
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm sm:text-[15px] text-amber-900 leading-relaxed">
              <Info className="w-5 h-5 mt-0.5 shrink-0 text-amber-600" aria-hidden />
              <p>The laboratory may need more time. This does not, by itself, indicate an abnormal result.</p>
            </div>

            <section aria-labelledby="delay-update" className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
              <h2 id="delay-update" className="text-base sm:text-[17px] font-bold text-slate-900">
                Update from the clinical team
              </h2>
              <p className="mt-1.5 text-sm sm:text-[15px] text-slate-600 leading-relaxed whitespace-pre-line">{order.delayNote}</p>
            </section>

            <section aria-labelledby="delay-next" className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
              <h2 id="delay-next" className="text-base sm:text-[17px] font-bold text-slate-900">
                What happens next
              </h2>
              <p className="mt-1.5 text-sm sm:text-[15px] text-slate-500 leading-relaxed">
                The team will check the status and provide an updated estimate. Contact us if your symptoms change.
              </p>
            </section>
          </PageColumns>
        </>
      )}
    </PageContainer>
  )
}

/** Guidance shown with a result, by type of check */
const RESULT_NOTES: Partial<Record<TestOrder["checkType"], string>> = {
  sexual_health: "A negative result cannot exclude every infection or an infection acquired too recently. Persistent symptoms need clinical advice.",
}

export function TestResults({ id }: { id: string }) {
  const test = useResource(id, fetchTest, "We couldn't load your results.")
  const order = test.data
  const result = order?.result

  return (
    <PageContainer className="space-y-5">
      {!order && <LoadState resource={test} label="Loading your results" />}

      {order && !result && (
        <>
          <PageHeader title={checkName(order)} description={`Reference ${order.reference}`} />
          <Notice icon={Info}>Your results aren&rsquo;t ready yet. You&rsquo;ll be told when a clinician has reviewed them.</Notice>
          <Link href={testHref(order.id)} className={actionButtonClass("primary", "justify-center")}>
            Follow your test
          </Link>
        </>
      )}

      {order && result && (
        <>
          <PageHeader
            title={result.followUpRequired ? "Please speak with your clinician" : "Your results"}
            description={[checkName(order), result.reviewerName ? `Reviewed by ${result.reviewerName}` : null, result.reviewedAt ? formatLongDate(result.reviewedAt) : null]
              .filter(Boolean)
              .join(" · ")}
          />

          <StatusChip tone={result.followUpRequired ? "amber" : "green"}>{result.followUpRequired ? "Clinical follow-up needed" : "Reviewed"}</StatusChip>

          <PageColumns
            aside={
              <SidePanel title="Your next steps">
                <div className="space-y-3">
                  {result.followUpRequired ? (
                    <>
                      <Link href={testPath(order.id, "results/discuss")} className={actionButtonClass("primary", "justify-center")}>
                        Request a results discussion
                      </Link>
                      <Link href={ROUTES.PORTAL.URGENT_HELP} className={actionButtonClass("outline", "justify-center border-blue-200")}>
                        Need urgent help?
                      </Link>
                    </>
                  ) : (
                    <>
                      <Link href={testPath(order.id, "results/discuss")} className={actionButtonClass("outline", "justify-center border-blue-200")}>
                        Discuss results
                      </Link>
                      <Link href={testHref(order.id)} className={actionButtonClass("soft", "justify-center")}>
                        <Check className="w-5 h-5" aria-hidden />
                        Back to your test
                      </Link>
                    </>
                  )}
                </div>
              </SidePanel>
            }
          >
            <section aria-labelledby="result-summary" className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
              <h2 id="result-summary" className="text-base sm:text-[17px] font-bold text-slate-900">
                {result.followUpRequired ? "Your next step" : "A clinician has reviewed your results"}
              </h2>
              <p className="mt-1.5 text-sm sm:text-[15px] text-slate-500 leading-relaxed">
                {result.followUpRequired
                  ? "Your clinician would like to talk this result through with you. Further assessment or confirmatory testing may be needed. The result alone is not a final diagnosis."
                  : "Read the result detail and the suggested next step. A test result should be considered alongside symptoms and test timing."}
              </p>
            </section>

            <section aria-labelledby="result-detail">
              <h2 id="result-detail" className="text-base font-bold text-slate-900">
                {checkName(order)} report
              </h2>
              <SummaryList
                rows={[
                  { label: "Findings", value: result.findings },
                  { label: "Clinical interpretation", value: result.interpretation },
                  { label: "Next step", value: result.nextStep },
                ]}
              />
            </section>

            {RESULT_NOTES[order.checkType] && <Notice icon={Info}>{RESULT_NOTES[order.checkType]}</Notice>}
          </PageColumns>
        </>
      )}
    </PageContainer>
  )
}

// ─── Results discussion ──────────────────────────────────────────────────────

const CONTACT_OPTIONS = [
  { value: "Secure message", label: "Secure message" },
  { value: "Telephone call", label: "Telephone call" },
  { value: "Video call", label: "Video call" },
]
const QUESTION_MAX_LENGTH = 2000

export function ResultsDiscussion({ id }: { id: string }) {
  const router = useRouter()
  const test = useResource(id, fetchTest, "We couldn't load your test.")
  const order = test.data
  const [contact, setContact] = useState(CONTACT_OPTIONS[0].value)
  const [question, setQuestion] = useState("Please explain my results and next steps.")
  const [isSending, setIsSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)

  const handleSend = async () => {
    if (!order || !question.trim()) return
    setSendError(null)
    setIsSending(true)
    try {
      // The API has no subject field, so the subject leads the message body
      const body = [`Results discussion: ${checkName(order)} (${order.reference})`, `Preferred contact: ${contact}`, question.trim()].join("\n\n")
      await messagingService.createThread({ topic: "follow_up", serviceCategory: "clinical", body: body.slice(0, MESSAGE_MAX_LENGTH) })
      router.push(testPath(order.id, "results/discuss/sent"))
    } catch (cause) {
      setSendError(getApiErrorMessage(cause, "We couldn't send your request. Please try again."))
      setIsSending(false)
    }
  }

  return (
    <PageContainer narrow className="space-y-5">
      <PageHeader title="Discuss your results" description="Ask the clinical team to arrange your next step." />
      {!order && <LoadState resource={test} label="Loading your test" />}

      {order && (
        <>
          <SelectField id="discuss-contact" label="Preferred contact" value={contact} options={CONTACT_OPTIONS} onChange={setContact} />
          <div>
            <label htmlFor="discuss-question" className={FIELD_LABEL}>
              Your question
            </label>
            <textarea
              id="discuss-question"
              rows={4}
              maxLength={QUESTION_MAX_LENGTH}
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              className={`${FIELD} py-3 resize-y`}
            />
          </div>

          {sendError && <ErrorState message={sendError} />}

          <button type="button" onClick={handleSend} disabled={isSending || !question.trim()} className={actionButtonClass("primary", "justify-center")}>
            {isSending ? "Sending…" : "Send request"}
          </button>

          <Notice icon={Info}>
            This request is for routine support. If you need help straight away,{" "}
            <Link href={ROUTES.PORTAL.URGENT_HELP} className="font-semibold text-[#0062F5] underline underline-offset-2">
              get urgent help
            </Link>
            .
          </Notice>
        </>
      )}
    </PageContainer>
  )
}

export function DiscussionSent({ id }: { id: string }) {
  return (
    <PageContainer narrow className="space-y-5 pt-4 sm:pt-6">
      <span aria-hidden className="mx-auto w-[88px] h-[88px] rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center">
        <Check className="w-10 h-10" strokeWidth={2.25} />
      </span>
      <div role="status">
        <h1 className="text-[28px] font-bold text-slate-900 tracking-tight leading-tight">Request received</h1>
        <p className="mt-2 text-sm sm:text-[15px] text-slate-500 leading-relaxed">
          Your clinical team will reply in Messages and arrange a review. Any additional fee is explained before anything is booked.
        </p>
      </div>
      <div className="space-y-3">
        <Link href={testPath(id, "results")} className={actionButtonClass("primary", "justify-center")}>
          Back to results
        </Link>
        <Link href={ROUTES.PORTAL.MESSAGES} className={actionButtonClass("outline", "justify-center border-blue-200")}>
          Go to Messages
        </Link>
      </div>
    </PageContainer>
  )
}
