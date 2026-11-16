"use client"

import React, { useId, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ChevronDown, Info } from "lucide-react"
import { getApiErrorMessage } from "@/lib/api-client"
import { ROUTES } from "@/lib/constants"
import { MESSAGE_MAX_LENGTH } from "@/lib/messaging"
import { findTopic, INSURANCE_TOPICS, SUPPORT_TOPICS, type SupportTopic } from "@/lib/support"
import { cn } from "@/lib/utils"
import { messagingService } from "@/services/messaging.service"
import { Notice } from "../messages/shared"
import { ErrorState, PageContainer, PageHeader, PRIMARY_BUTTON } from "../ui"

const DETAIL_MAX_LENGTH = 120
// The API has no subject, topic or reference field, so they lead the message body
const BODY_MAX_LENGTH = MESSAGE_MAX_LENGTH - DETAIL_MAX_LENGTH - 120

const FIELD_CLASS =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0062F5] focus:ring-2 focus:ring-blue-100"
const LABEL_CLASS = "block mb-2 text-[15px] sm:text-base font-semibold text-slate-900"
const INVALID_CLASS = "border-red-400 focus:border-red-500 focus:ring-red-100"

interface FormConfig {
  title: string
  description: string
  topics: SupportTopic[]
  /** The single-line field under the topic: a subject, or a policy or claim reference */
  detail: { label: string; placeholder: string; required: boolean; missing: string }
  messageLabel: string
  messagePlaceholder: string
  formatBody: (topic: SupportTopic, detail: string, message: string) => string
  submitLabel: string
  notice: React.ReactNode
  /** Safety notices sit before the button; information about what happens next follows it */
  noticeAfterButton: boolean
}

const FORMS = {
  general: {
    title: "Contact support",
    description: "Tell us what you need help with.",
    topics: SUPPORT_TOPICS,
    detail: { label: "Subject", placeholder: "e.g. I can't update my address", required: true, missing: "Enter a subject" },
    messageLabel: "Your message",
    messagePlaceholder: "Tell us what happened and what you need. Please don't include card numbers or passwords.",
    formatBody: (topic, subject, message) => `${subject}\n\nTopic: ${topic.label}\n\n${message}`,
    submitLabel: "Send request",
    noticeAfterButton: false,
    notice: (
      <Notice icon={Info} tone="green" title="Support requests are not monitored for emergencies.">
        If you need medical help now,{" "}
        <Link href={ROUTES.PORTAL.URGENT_HELP} className="font-medium text-[#0062F5] hover:underline">
          see urgent help
        </Link>
        .
      </Notice>
    ),
  },
  insurance: {
    title: "Insurance support",
    description: "Tell us which part of your insurance journey needs attention.",
    topics: INSURANCE_TOPICS,
    detail: {
      label: "Policy or claim reference",
      placeholder: "Optional. You'll find it on your policy documents",
      required: false,
      missing: "Enter your policy or claim reference",
    },
    messageLabel: "Your question",
    messagePlaceholder: "Tell us what you'd like to know, or what has happened with your policy or claim.",
    formatBody: (topic, reference, message) =>
      `Insurance: ${topic.label}${reference ? `\nPolicy or claim reference: ${reference}` : ""}\n\n${message}`,
    submitLabel: "Send enquiry",
    noticeAfterButton: true,
    notice: (
      <Notice icon={Info}>
        Your insurer makes the final decision on cover and claims. If your enquiry needs your insurer, we&rsquo;ll tell
        you who is handling it and how to raise a complaint with them if you&rsquo;re unhappy with the outcome.
      </Notice>
    ),
  },
} satisfies Record<string, FormConfig>

export type SupportFormKind = keyof typeof FORMS

export function SupportRequestForm({ kind, initialTopic }: { kind: SupportFormKind; initialTopic?: string }) {
  const config: FormConfig = FORMS[kind]
  const router = useRouter()
  const [topicId, setTopicId] = useState(() => (findTopic(config.topics, initialTopic) ?? config.topics[0]).id)
  const [detail, setDetail] = useState("")
  const [body, setBody] = useState("")
  const [showErrors, setShowErrors] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)
  const detailErrorId = useId()
  const bodyErrorId = useId()
  const counterId = useId()

  const topic = findTopic(config.topics, topicId) ?? config.topics[0]
  const isDetailMissing = config.detail.required && !detail.trim()
  const isBodyMissing = !body.trim()
  const detailMissing = showErrors && isDetailMissing
  const bodyMissing = showErrors && isBodyMissing

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isDetailMissing || isBodyMissing) {
      setShowErrors(true)
      document.getElementById(isDetailMissing ? "support-detail" : "support-message")?.focus()
      return
    }
    setSendError(null)
    setIsSending(true)
    try {
      const threadId = await messagingService.createThread({
        serviceCategory: topic.serviceCategory,
        topic: topic.topic,
        body: config.formatBody(topic, detail.trim(), body.trim()),
      })
      router.push(threadId ? `${ROUTES.PORTAL.SUPPORT_SENT}?thread=${encodeURIComponent(threadId)}` : ROUTES.PORTAL.SUPPORT_SENT)
    } catch (cause) {
      setSendError(getApiErrorMessage(cause, "We couldn't send your request. Please try again."))
      setIsSending(false)
    }
  }

  return (
    <PageContainer narrow className="space-y-6">
      <PageHeader title={config.title} description={config.description} />

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div>
          <label htmlFor="support-topic" className={LABEL_CLASS}>
            Topic
          </label>
          <div className="relative">
            <select
              id="support-topic"
              value={topicId}
              onChange={(event) => setTopicId(event.target.value)}
              className={cn(FIELD_CLASS, "appearance-none pr-11 cursor-pointer")}
            >
              {config.topics.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" aria-hidden />
          </div>
        </div>

        <div>
          <label htmlFor="support-detail" className={LABEL_CLASS}>
            {config.detail.label}
          </label>
          {detailMissing && (
            <p id={detailErrorId} className="mb-2 text-sm font-medium text-red-600">
              {config.detail.missing}
            </p>
          )}
          <input
            id="support-detail"
            type="text"
            value={detail}
            onChange={(event) => setDetail(event.target.value)}
            maxLength={DETAIL_MAX_LENGTH}
            required={config.detail.required}
            aria-invalid={detailMissing}
            aria-describedby={detailMissing ? detailErrorId : undefined}
            placeholder={config.detail.placeholder}
            className={cn(FIELD_CLASS, detailMissing && INVALID_CLASS)}
          />
        </div>

        <div>
          <label htmlFor="support-message" className={LABEL_CLASS}>
            {config.messageLabel}
          </label>
          {bodyMissing && (
            <p id={bodyErrorId} className="mb-2 text-sm font-medium text-red-600">
              Enter your {config.messageLabel.replace(/^Your /, "").toLowerCase()}
            </p>
          )}
          <textarea
            id="support-message"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={5}
            maxLength={BODY_MAX_LENGTH}
            required
            aria-invalid={bodyMissing}
            aria-describedby={cn(counterId, bodyMissing && bodyErrorId)}
            placeholder={config.messagePlaceholder}
            className={cn(FIELD_CLASS, "resize-y min-h-[120px]", bodyMissing && INVALID_CLASS)}
          />
          <p id={counterId} className="mt-1.5 text-right text-xs text-slate-400">
            {body.length.toLocaleString("en-GB")} / {BODY_MAX_LENGTH.toLocaleString("en-GB")}
          </p>
        </div>

        {!config.noticeAfterButton && config.notice}
        {sendError && <ErrorState message={sendError} />}

        <button type="submit" disabled={isSending} className={PRIMARY_BUTTON}>
          {isSending ? "Sending…" : config.submitLabel}
        </button>

        {config.noticeAfterButton && config.notice}
      </form>
    </PageContainer>
  )
}
