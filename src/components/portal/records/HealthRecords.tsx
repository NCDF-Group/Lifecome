"use client"

import React from "react"
import Link from "next/link"
import { ArrowRight, ClipboardList, FileText, FlaskConical, HeartPulse, Info, Leaf, Pill, Plus, Stethoscope, type LucideIcon } from "lucide-react"
import { SummaryList, actionButtonClass } from "@/components/portal/appointments/shared"
import { Notice } from "@/components/portal/messages/shared"
import { EmptyState, ErrorState, LoadingCards, PageColumns, PageContainer, PageHeader, SidePanel, StatusChip, type ActionItem, type ChipTone } from "@/components/portal/ui"
import { useAuth } from "@/context/AuthContext"
import { useResource, type Resource } from "@/hooks/useResource"
import { formatLongDate, formatTime } from "@/lib/appointments"
import { ROUTES } from "@/lib/constants"
import {
  CARE_PLAN_STATUS_LABELS,
  MENOPAUSE_STATUS_LABELS,
  PRESCRIPTION_STATUS_LABELS,
  REFERRAL_STATUS_LABELS,
  recordUpdates,
  type CarePlan,
  type MenopauseAssessment,
  type MenopauseStatus,
  type Prescription,
  type RecordUpdate,
  type RecordUpdateKind,
  type Referral,
} from "@/lib/records"
import { cn } from "@/lib/utils"
import { recordsService } from "@/services/records.service"
import { ServiceRow } from "../services/shared"
import { CARD_GRID } from "@/components/portal/styles"

const detailHref = (base: string, id: string) => `${base}/${encodeURIComponent(id)}`
const consultationHref = (id: string) => detailHref(ROUTES.PORTAL.CONSULTATION_NOTES, id)

const fetchRecords = () => recordsService.getMine()
const fetchConsultation = (id: string) => recordsService.getConsultation(id)
const fetchPrescription = (id: string) => recordsService.getPrescription(id)
const fetchReferral = (id: string) => recordsService.getReferral(id)
const fetchResult = (id: string) => recordsService.getResult(id)
const fetchCarePlans = () => recordsService.getCarePlans()
const fetchMenopause = () => recordsService.getMenopauseAssessments()

/** Questions about the record go to the GP care team */
const askCareTeamHref = (subject: string) => `${ROUTES.PORTAL.NEW_MESSAGE}?team=gp&topic=clinical_query&subject=${encodeURIComponent(subject)}`

const OUTLINE = actionButtonClass("outline", "justify-center border-blue-200")

// ─── Shared pieces ───────────────────────────────────────────────────────────

function LoadState({ resource, label }: { resource: Pick<Resource<unknown>, "isLoading" | "error" | "reload">; label: string }) {
  return (
    <>
      {resource.isLoading && <LoadingCards count={3} label={label} />}
      {resource.error && <ErrorState message={resource.error} onRetry={resource.reload} />}
    </>
  )
}

/** The record laid out as a document, which "Download or print" saves on its own */
function RecordDocument({ kind, title, date, sections }: { kind: string; title: string; date: string; sections: React.ReactNode[] }) {
  const { user } = useAuth()
  return (
    <article data-print-document className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <p className="text-xs sm:text-[13px] font-bold uppercase tracking-wider text-slate-500">LifeCome Health · {kind}</p>
      <h2 className="mt-3 text-lg sm:text-xl font-bold text-slate-900">{title}</h2>
      <p className="mt-2 text-sm text-slate-500">{[user?.name, formatLongDate(date)].filter(Boolean).join(" · ")}</p>
      {sections.map((section, index) => (
        <div key={index} className="mt-4 border-t border-slate-200 pt-4 text-sm sm:text-[15px] text-slate-600 leading-relaxed whitespace-pre-line">
          {section}
        </div>
      ))}
    </article>
  )
}

function DownloadButton() {
  return (
    <button type="button" onClick={() => window.print()} className={OUTLINE}>
      Download or print
    </button>
  )
}

function Labelled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <span className="font-semibold text-slate-900">{label}: </span>
      {children}
    </>
  )
}

function RecordCard({ title, meta, chip, children, href }: { title: string; meta?: string; chip?: { tone: ChipTone; label: string }; children?: React.ReactNode; href?: string }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base sm:text-[17px] font-bold text-slate-900 leading-snug">{title}</h2>
          {meta && <p className="mt-0.5 text-sm text-slate-500">{meta}</p>}
        </div>
        {chip && <StatusChip tone={chip.tone}>{chip.label}</StatusChip>}
      </div>
      {children && <div className="mt-3 text-sm sm:text-[15px] text-slate-600 leading-relaxed whitespace-pre-line">{children}</div>}
      {href && (
        <Link href={href} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-[#0062F5] hover:underline">
          View consultation
          <ArrowRight className="w-4 h-4" aria-hidden />
        </Link>
      )}
    </article>
  )
}

const byLine = (name: string | null, at: string) => [name, formatLongDate(at)].filter(Boolean).join(" · ")

const CARE_PLAN_TONES: Record<CarePlan["status"], ChipTone> = {
  active: "green",
  superseded: "grey",
  completed: "blue",
}

function CarePlanCard({ item, linkToConsultation = true }: { item: CarePlan; linkToConsultation?: boolean }) {
  return (
    <RecordCard
      title={`Care plan${item.version !== "1" ? ` · version ${item.version}` : ""}`}
      meta={byLine(item.providerName, item.createdAt)}
      chip={{
        tone: CARE_PLAN_TONES[item.status],
        label: CARE_PLAN_STATUS_LABELS[item.status],
      }}
      href={linkToConsultation && item.encounterId ? consultationHref(item.encounterId) : undefined}
    >
      {item.summary}
      {item.followUpDueAt && <span className="mt-2 block font-semibold text-slate-900">Follow-up due {formatLongDate(item.followUpDueAt)}</span>}
    </RecordCard>
  )
}

/** One row per record on a list page, opening its detail page */
function RecordRows({
  items,
}: {
  items: {
    id: string
    title: string
    description: string
    href: string
    icon: LucideIcon
  }[]
}) {
  return (
    <ul className={CARD_GRID}>
      {items.map((item) => (
        <li key={item.id}>
          <ServiceRow
            size="lg"
            item={{
              title: item.title,
              description: item.description,
              href: item.href,
              icon: item.icon,
              tone: "blue",
            }}
          />
        </li>
      ))}
    </ul>
  )
}

// ─── Hub ─────────────────────────────────────────────────────────────────────

const UPDATES: ActionItem = {
  title: "Professional record updates",
  description: "Notes, prescriptions, results and plans from your professionals",
  href: ROUTES.PORTAL.RECORD_UPDATES,
  icon: FileText,
  tone: "blue",
}

const SECTIONS: ActionItem[] = [
  {
    title: "Consultation notes",
    description: "Your GP appointment summaries",
    href: ROUTES.PORTAL.CONSULTATION_NOTES,
    icon: FileText,
    tone: "blue",
  },
  {
    title: "Prescriptions",
    description: "Issued prescriptions and status",
    href: ROUTES.PORTAL.PRESCRIPTIONS,
    icon: Plus,
    tone: "blue",
  },
  {
    title: "Referrals",
    description: "Referral documents and next steps",
    href: ROUTES.PORTAL.REFERRALS,
    icon: ArrowRight,
    tone: "blue",
  },
  {
    title: "Test results",
    description: "Results shared by your clinician",
    href: ROUTES.PORTAL.TEST_RESULTS,
    icon: FileText,
    tone: "blue",
  },
  {
    title: "Menopause care plan",
    description: "Your assessment and review journey",
    href: ROUTES.PORTAL.MENOPAUSE_CARE_PLAN,
    icon: Leaf,
    tone: "blue",
  },
  {
    title: "Care plans",
    description: "Next steps agreed with your clinician",
    href: ROUTES.PORTAL.CARE_PLANS,
    icon: HeartPulse,
    tone: "blue",
  },
]

export function HealthRecordsHub() {
  return (
    <PageContainer className="space-y-5">
      <ServiceRow item={UPDATES} size="lg" />

      <PageHeader title="Your health records" description="Your information, easy to find." />

      <ul className={CARD_GRID}>
        {SECTIONS.map((item) => (
          <li key={item.title}>
            <ServiceRow item={item} size="lg" />
          </li>
        ))}
      </ul>

      <Notice icon={Info}>Your record is updated by the professionals involved in your care. If something looks wrong, message your care team.</Notice>
    </PageContainer>
  )
}

// ─── Professional record updates ─────────────────────────────────────────────

const UPDATE_ICONS: Record<RecordUpdateKind, LucideIcon> = {
  consultation: Stethoscope,
  prescription: Pill,
  referral: ArrowRight,
  result: FlaskConical,
  care_plan: HeartPulse,
}

function updateHref(update: RecordUpdate) {
  switch (update.kind) {
    case "consultation":
      return consultationHref(update.id)
    case "prescription":
      return detailHref(ROUTES.PORTAL.PRESCRIPTIONS, update.id)
    case "referral":
      return detailHref(ROUTES.PORTAL.REFERRALS, update.id)
    case "result":
      return detailHref(ROUTES.PORTAL.TEST_RESULTS, update.id)
    case "care_plan":
      return ROUTES.PORTAL.CARE_PLANS
  }
}

export function RecordUpdates() {
  const records = useResource("records", fetchRecords, "We couldn't load your record updates.")
  const updates = records.data ? recordUpdates(records.data) : []

  return (
    <PageContainer className="space-y-5">
      <PageHeader title="Professional record updates" description="Notes, prescriptions, results and plans from your professionals." />
      <LoadState resource={records} label="Loading your record updates" />

      {records.data && updates.length === 0 && (
        <EmptyState icon={ClipboardList} title="No updates yet" description="When a professional adds to your record after an appointment, it appears here." />
      )}
      {updates.length > 0 && (
        <RecordRows
          items={updates.map((update) => ({
            id: update.key,
            title: update.title,
            description: `${update.description} · ${formatLongDate(update.at)}`,
            href: updateHref(update),
            icon: UPDATE_ICONS[update.kind],
          }))}
        />
      )}
    </PageContainer>
  )
}

// ─── Consultation notes ──────────────────────────────────────────────────────

export function ConsultationNotes() {
  const records = useResource("records", fetchRecords, "We couldn't load your consultation notes.")
  const consultations = records.data?.consultations ?? []

  return (
    <PageContainer className="space-y-5">
      <PageHeader title="Consultation notes" description="Summaries of your GP appointments." />
      <LoadState resource={records} label="Loading your consultations" />

      {records.data && consultations.length === 0 && (
        <EmptyState
          icon={FileText}
          title="No consultation notes yet"
          description="After a GP appointment, your clinician's summary appears here."
          action={
            <Link href={ROUTES.PORTAL.BOOK} className={actionButtonClass("primary", "justify-center px-5")}>
              Book an appointment
            </Link>
          }
        />
      )}
      {consultations.length > 0 && (
        <RecordRows
          items={consultations.map((item) => ({
            id: item.id,
            title: formatLongDate(item.occurredAt),
            description: [item.providerName, item.providerSpecialty].filter(Boolean).join(" · "),
            href: consultationHref(item.id),
            icon: Stethoscope,
          }))}
        />
      )}
    </PageContainer>
  )
}

export function ConsultationDetailView({ id }: { id: string }) {
  const detail = useResource(id, fetchConsultation, "We couldn't load this consultation.")
  const data = detail.data
  const issued = data
    ? [
        ...data.prescriptions.map((item) => ({
          id: item.id,
          title: item.medicationName,
          description: "Prescription",
          href: detailHref(ROUTES.PORTAL.PRESCRIPTIONS, item.id),
          icon: Plus,
        })),
        ...data.referrals.map((item) => ({
          id: item.id,
          title: item.referredToDescription || "Referral",
          description: "Referral",
          href: detailHref(ROUTES.PORTAL.REFERRALS, item.id),
          icon: ArrowRight,
        })),
      ]
    : []

  return (
    <PageContainer className="space-y-5">
      {!data && <LoadState resource={detail} label="Loading your consultation" />}

      {data && (
        <>
          <PageHeader title="Consultation record" description={`${data.consultation.providerSpecialty ?? "Consultation"} · ${formatLongDate(data.consultation.occurredAt)}`} />

          <PageColumns
            aside={
              <SidePanel title="Actions">
                <div className="space-y-3">
                  {data.notes.length > 0 && <DownloadButton />}
                  <Link href={askCareTeamHref(`A question about my consultation on ${formatLongDate(data.consultation.occurredAt)}`)} className={OUTLINE}>
                    Message your GP team
                  </Link>
                </div>
              </SidePanel>
            }
          >
            {data.notes.length === 0 ? (
              <Notice icon={Info}>Your clinician hasn&rsquo;t signed off the notes for this appointment yet.</Notice>
            ) : (
              <RecordDocument
                kind="Consultation record"
                title="GP consultation summary"
                date={data.consultation.occurredAt}
                sections={[
                  `${data.consultation.providerName} · ${formatTime(data.consultation.occurredAt)}`,
                  ...data.notes.map((note) => (note.amendsNoteId ? `Correction to an earlier note\n\n${note.body}` : note.body)),
                  ...data.carePlans
                    .filter((plan) => plan.status === "active")
                    .map((plan) => (
                      <Labelled key={plan.id} label="Agreed care plan">
                        {plan.summary}
                      </Labelled>
                    )),
                ]}
              />
            )}

            {issued.length > 0 && (
              <section aria-labelledby="consultation-issued" className="space-y-2.5">
                <h2 id="consultation-issued" className="text-base font-bold text-slate-900">
                  Issued at this consultation
                </h2>
                <RecordRows items={issued} />
              </section>
            )}
          </PageColumns>
        </>
      )}
    </PageContainer>
  )
}

// ─── Prescriptions ───────────────────────────────────────────────────────────

export function Prescriptions() {
  const records = useResource("records", fetchRecords, "We couldn't load your prescriptions.")
  const prescriptions = records.data?.prescriptions ?? []

  return (
    <PageContainer className="space-y-5">
      <PageHeader title="Your prescriptions" description="Prescriptions appear after review by a clinician." />
      <LoadState resource={records} label="Loading your prescriptions" />

      {records.data && prescriptions.length === 0 && (
        <EmptyState icon={Pill} title="No prescriptions" description="Prescriptions your clinician issues after an appointment appear here." />
      )}
      {prescriptions.length > 0 && (
        <RecordRows
          items={prescriptions.map((item) => ({
            id: item.id,
            title: item.medicationName,
            description: `${PRESCRIPTION_STATUS_LABELS[item.status]} · ${formatLongDate(item.createdAt)}`,
            href: detailHref(ROUTES.PORTAL.PRESCRIPTIONS, item.id),
            icon: Plus,
          }))}
        />
      )}

      <Notice icon={Info}>Booking a consultation does not guarantee a prescription.</Notice>
    </PageContainer>
  )
}

const PRESCRIPTION_TONES: Record<Prescription["status"], ChipTone> = {
  issued: "blue",
  sent_to_pharmacy: "blue",
  dispensed: "green",
  cancelled: "grey",
}

function PrescriptionSummary({ item }: { item: Prescription }) {
  return (
    <SummaryList
      rows={[
        { label: "Reference", value: item.reference ?? "Not yet assigned" },
        { label: "Clinician", value: item.prescribedByName ?? "Your clinician" },
        { label: "Status", value: PRESCRIPTION_STATUS_LABELS[item.status] },
        { label: "Medicine", value: item.medicationName },
        { label: "Pharmacy", value: item.pharmacy ?? "Not selected" },
      ]}
    />
  )
}

function ReferralSummary({ item }: { item: Referral }) {
  return (
    <SummaryList
      rows={[
        { label: "Reference", value: item.reference ?? "Not yet assigned" },
        { label: "Status", value: REFERRAL_STATUS_LABELS[item.status] },
        { label: "Specialty", value: item.specialty ?? item.referredToDescription },
        { label: "Next step", value: item.nextStep ?? "Your care team will update you" },
      ]}
    />
  )
}

export function PrescriptionDetail({ id }: { id: string }) {
  const prescription = useResource(id, fetchPrescription, "We couldn't load this prescription.")
  const item = prescription.data

  return (
    <PageContainer className="space-y-5">
      {!item && <LoadState resource={prescription} label="Loading your prescription" />}

      {item && (
        <>
          <PageHeader title="Prescription record" description={`Issued ${formatLongDate(item.createdAt)}`} />
          <StatusChip tone={PRESCRIPTION_TONES[item.status]}>{PRESCRIPTION_STATUS_LABELS[item.status]}</StatusChip>

          <PageColumns
            aside={
              <SidePanel>
                <div className="hidden lg:block">
                  <PrescriptionSummary item={item} />
                </div>
                <div className="space-y-3">
                  <DownloadButton />
                  {item.encounterId && (
                    <Link href={consultationHref(item.encounterId)} className={OUTLINE}>
                      View the consultation
                    </Link>
                  )}
                  <Link href={askCareTeamHref(`A question about my prescription: ${item.medicationName}`)} className={OUTLINE}>
                    Ask about this prescription
                  </Link>
                </div>
              </SidePanel>
            }
          >
            {/* On phones the summary stays above the record, and moves into the side panel on a computer */}
            <div className="lg:hidden">
              <PrescriptionSummary item={item} />
            </div>
            <RecordDocument
              kind="Prescription record"
              title={item.medicationName}
              date={item.createdAt}
              sections={[
                <Labelled key="instructions" label="How to take it">
                  {item.instructions}
                </Labelled>,
                [
                  item.prescribedByName ? `Prescribed by ${item.prescribedByName}.` : null,
                  item.reference ? `Reference ${item.reference}.` : null,
                  item.pharmacy ? `Sent to ${item.pharmacy}.` : null,
                ]
                  .filter(Boolean)
                  .join(" "),
              ]}
            />

            <Notice icon={Info}>This record isn&rsquo;t a prescription form and can&rsquo;t be used to collect medicine. Your pharmacy receives the prescription directly.</Notice>
          </PageColumns>
        </>
      )}
    </PageContainer>
  )
}

// ─── Referrals ───────────────────────────────────────────────────────────────

export function Referrals() {
  const records = useResource("records", fetchRecords, "We couldn't load your referrals.")
  const referrals = records.data?.referrals ?? []

  return (
    <PageContainer className="space-y-5">
      <PageHeader title="Your referrals" description="Keep track of your next steps." />
      <LoadState resource={records} label="Loading your referrals" />

      {records.data && referrals.length === 0 && (
        <EmptyState icon={ArrowRight} title="No referrals" description="If your clinician refers you to another service, the details appear here." />
      )}
      {referrals.length > 0 && (
        <RecordRows
          items={referrals.map((item) => ({
            id: item.id,
            title: item.referredToDescription || "Referral",
            description: `${REFERRAL_STATUS_LABELS[item.status]} · ${formatLongDate(item.createdAt)}`,
            href: detailHref(ROUTES.PORTAL.REFERRALS, item.id),
            icon: ArrowRight,
          }))}
        />
      )}
    </PageContainer>
  )
}

const REFERRAL_TONES: Record<Referral["status"], ChipTone> = {
  sent: "amber",
  accepted: "blue",
  appointment_arranged: "blue",
  completed: "green",
  declined: "grey",
}

export function ReferralDetail({ id }: { id: string }) {
  const referral = useResource(id, fetchReferral, "We couldn't load this referral.")
  const item = referral.data

  return (
    <PageContainer className="space-y-5">
      {!item && <LoadState resource={referral} label="Loading your referral" />}

      {item && (
        <>
          <PageHeader title="Referral details" description={item.referredToDescription || "Your referral"} />
          <StatusChip tone={REFERRAL_TONES[item.status]}>{REFERRAL_STATUS_LABELS[item.status]}</StatusChip>

          <PageColumns
            aside={
              <SidePanel>
                <div className="hidden lg:block">
                  <ReferralSummary item={item} />
                </div>
                <div className="space-y-3">
                  <DownloadButton />
                  <Link href={askCareTeamHref(`A question about my referral${item.reference ? ` (${item.reference})` : ""}`)} className={OUTLINE}>
                    Ask about this referral
                  </Link>
                </div>
              </SidePanel>
            }
          >
            <div className="lg:hidden">
              <ReferralSummary item={item} />
            </div>
            <Notice icon={Info}>Referral appointments and any fees are arranged with the receiving provider.</Notice>

            <RecordDocument
              kind="Referral letter"
              title={`Referral to ${item.referredToDescription || "a specialist service"}`}
              date={item.createdAt}
              sections={[
                <Labelled key="reason" label="Reason for referral">
                  {item.reason}
                </Labelled>,
                ...(item.nextStep
                  ? [
                      <Labelled key="next" label="What happens next">
                        {item.nextStep}
                      </Labelled>,
                    ]
                  : []),
                [item.referredByName ? `Referred by ${item.referredByName}.` : null, item.reference ? `Reference ${item.reference}.` : null].filter(Boolean).join(" "),
              ]}
            />
          </PageColumns>
        </>
      )}
    </PageContainer>
  )
}

// ─── Test results ────────────────────────────────────────────────────────────

export function ClinicalResults() {
  const records = useResource("records", fetchRecords, "We couldn't load your results.")
  const results = records.data?.results ?? []

  return (
    <PageContainer className="space-y-5">
      <PageHeader title="Test results" description="Results your clinician has reviewed and shared." />

      <ServiceRow
        item={{
          title: "Health check results",
          description: "Tests you booked through Tests & health checks",
          href: ROUTES.PORTAL.MY_TESTS,
          icon: FlaskConical,
          tone: "blue",
        }}
      />

      <LoadState resource={records} label="Loading your results" />

      {records.data && results.length === 0 && (
        <EmptyState icon={FlaskConical} title="No results shared yet" description="Results ordered at a consultation appear here once a clinician has reviewed them." />
      )}
      {results.length > 0 && (
        <RecordRows
          items={results.map((item) => ({
            id: item.id,
            title: item.testName,
            description: `Reviewed · ${formatLongDate(item.reviewedAt ?? item.receivedAt)}`,
            href: detailHref(ROUTES.PORTAL.TEST_RESULTS, item.id),
            icon: FileText,
          }))}
        />
      )}
    </PageContainer>
  )
}

export function ResultDetail({ id }: { id: string }) {
  const result = useResource(id, fetchResult, "We couldn't load this result.")
  const item = result.data

  return (
    <PageContainer className="space-y-5">
      {!item && <LoadState resource={result} label="Loading your result" />}

      {item && (
        <>
          <PageHeader title="Result summary" description={`Reviewed · ${formatLongDate(item.reviewedAt ?? item.receivedAt)}`} />

          <PageColumns
            aside={
              <SidePanel title="Actions">
                <div className="space-y-3">
                  <DownloadButton />
                  <Link href={askCareTeamHref(`A question about my result: ${item.testName}`)} className={OUTLINE}>
                    Ask your care team
                  </Link>
                </div>
              </SidePanel>
            }
          >
            <RecordDocument
              kind="Result report"
              title={item.testName}
              date={item.reviewedAt ?? item.receivedAt}
              sections={[
                item.resultSummary ?? "Your clinician has reviewed this result. Message your care team to talk it through.",
                [
                  item.reviewedByName ? `Reviewed by ${item.reviewedByName}${item.reviewedAt ? ` on ${formatLongDate(item.reviewedAt)}` : ""}.` : null,
                  item.originatingProviderName ? `Reported by ${item.originatingProviderName}.` : null,
                ]
                  .filter(Boolean)
                  .join(" "),
              ]}
            />

            <Notice icon={Info}>A result should be read alongside your symptoms and history. Your clinician will contact you if anything needs follow-up.</Notice>
          </PageColumns>
        </>
      )}
    </PageContainer>
  )
}

// ─── Menopause care plan ─────────────────────────────────────────────────────

const MENOPAUSE_STAGES = [
  {
    title: "Assessment",
    description: "Your priorities and history are recorded.",
  },
  {
    title: "GP consultation",
    description: "Discuss symptoms and care options with your GP.",
  },
  {
    title: "Ongoing review",
    description: "Review your experience and any agreed treatment.",
  },
] as const

/** The stage in progress for the latest assessment */
const menopauseStage = (latest: MenopauseAssessment | undefined) => (!latest ? 0 : latest.status === "reviewed" ? 2 : 1)

const MENOPAUSE_TONES: Record<MenopauseStatus, ChipTone> = {
  submitted: "blue",
  under_clinician_review: "amber",
  reviewed: "green",
}

export function MenopauseCarePlan() {
  const assessments = useResource("menopause", fetchMenopause, "We couldn't load your menopause care plan.")
  const latest = assessments.data?.[0]
  const stage = menopauseStage(latest)

  return (
    <PageContainer className="space-y-5">
      <PageHeader title="Your menopause care plan" description="Support that continues beyond your appointment." />
      {!assessments.data && <LoadState resource={assessments} label="Loading your menopause care plan" />}

      {assessments.data && (
        <>
          {latest ? <StatusChip tone={MENOPAUSE_TONES[latest.status]}>{MENOPAUSE_STATUS_LABELS[latest.status]}</StatusChip> : <StatusChip tone="grey">Not started</StatusChip>}

          <PageColumns
            aside={
              <SidePanel title="Next steps">
                <div className="space-y-3">
                  {latest ? (
                    <Link
                      href={`${ROUTES.PORTAL.BOOK_ONLINE_GP}?reason=menopause&discuss=${encodeURIComponent("Menopause treatment review: how my symptoms and any current treatment are going")}`}
                      className={actionButtonClass("primary", "justify-center")}
                    >
                      Book a review
                    </Link>
                  ) : (
                    <Link href={ROUTES.PORTAL.MENOPAUSE_ASSESSMENT} className={actionButtonClass("primary", "justify-center")}>
                      Start your assessment
                    </Link>
                  )}
                  <Link href={askCareTeamHref("A question about my menopause care")} className={OUTLINE}>
                    Message the GP team
                  </Link>
                </div>
              </SidePanel>
            }
          >
            <ol aria-label="Your menopause care" className="space-y-0">
              {MENOPAUSE_STAGES.map((item, index) => {
                const state = index < stage ? "done" : index === stage && latest ? "current" : "upcoming"
                return (
                  <li key={item.title} className="relative flex gap-4 pb-6 last:pb-0">
                    {index < MENOPAUSE_STAGES.length - 1 && <span aria-hidden className="absolute left-[7px] top-4 bottom-0 w-0.5 bg-slate-200" />}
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
                      <p className="text-sm text-slate-500">{item.description}</p>
                    </div>
                  </li>
                )
              })}
            </ol>

            <section aria-labelledby="menopause-treatment" className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
              <h2 id="menopause-treatment" className="text-base sm:text-[17px] font-bold text-slate-900">
                Treatment and HRT
              </h2>
              <p className="mt-1.5 text-sm sm:text-[15px] text-slate-500 leading-relaxed whitespace-pre-line">
                {latest?.status === "reviewed" && latest.clinicianFeedback
                  ? latest.clinicianFeedback
                  : "Your clinician will record any treatment options you agree here after your consultation."}
              </p>
              {latest?.goals && (
                <p className="mt-3 text-sm text-slate-600">
                  <Labelled label="What matters most to you">{latest.goals}</Labelled>
                </p>
              )}
            </section>
          </PageColumns>
        </>
      )}
    </PageContainer>
  )
}

// ─── Care plans ──────────────────────────────────────────────────────────────

export function CarePlans() {
  const plans = useResource("care-plans", fetchCarePlans, "We couldn't load your care plans.")
  const items = plans.data ?? []

  return (
    <PageContainer className="space-y-5">
      <PageHeader title="Your care plans" description="Next steps agreed with your clinician." />
      <LoadState resource={plans} label="Loading your care plans" />

      {plans.data && items.length === 0 && (
        <EmptyState icon={HeartPulse} title="No care plans yet" description="After a consultation, the plan you agree with your clinician appears here." />
      )}
      {items.length > 0 && (
        <div className={CARD_GRID}>
          {items.map((item) => (
            <CarePlanCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </PageContainer>
  )
}
