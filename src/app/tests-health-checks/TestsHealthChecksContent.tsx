"use client"

import React, { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  Activity,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  FileText,
  FlaskConical,
  Heart,
  Hospital,
  Info,
  Lock,
  MessageSquare,
  ShieldCheck,
  Stethoscope,
  Wallet,
  type LucideIcon,
} from "lucide-react"
import { Navbar } from "@/components/layout/Navbar"
import { Footer } from "@/components/layout/Footer"
import { BrandLogo } from "@/components/common/BrandLogo"
import { ROUTES } from "@/lib/constants"

// Booking, results and support live in the patient portal; signed-out visitors sign in first
const TESTS = ROUTES.PORTAL.TESTS

interface Check {
  title: string
  description: string
  href: string
  icon: LucideIcon
  tone: "blue" | "green"
}

const CHECKS: Check[] = [
  {
    title: "General Health Checks",
    description: "A focused review of your health and risk factors, with tests chosen for you.",
    href: `${TESTS}/general-health`,
    icon: Heart,
    tone: "blue",
  },
  {
    title: "Diabetes & Cholesterol",
    description: "Clinician-selected checks of your blood sugar and cholesterol.",
    href: `${TESTS}/diabetes-cholesterol`,
    icon: Activity,
    tone: "blue",
  },
  {
    title: "Sexual Health Check",
    description: "Private, paid testing for adults 18+, with discreet contact.",
    href: ROUTES.PORTAL.SEXUAL_HEALTH_CHECK,
    icon: Lock,
    tone: "green",
  },
  {
    title: "Blood & Urine Tests",
    description: "Laboratory tests matched to your clinical needs.",
    href: `${TESTS}/blood-urine`,
    icon: FlaskConical,
    tone: "blue",
  },
  {
    title: "Heart & Breathing",
    description: "Assessment-led checks of your heart and breathing.",
    href: `${TESTS}/heart-breathing`,
    icon: Stethoscope,
    tone: "blue",
  },
  {
    title: "My tests & results",
    description: "Follow each test from sample to reviewed result.",
    href: ROUTES.PORTAL.MY_TESTS,
    icon: ClipboardList,
    tone: "green",
  },
]

const STEPS = [
  { title: "Choose your check", text: "Pick the check that fits what you'd like to know.", icon: ClipboardList },
  { title: "Clinical assessment", text: "A clinician confirms which tests are right for you.", icon: Stethoscope },
  { title: "Sample and laboratory", text: "Your sample is collected and processed by the laboratory.", icon: FlaskConical },
  { title: "Reviewed results", text: "A clinician reviews your results and agrees the next step.", icon: CheckCircle2 },
]

const RESULT_POINTS = [
  { label: "Every result reviewed by a clinician", icon: ShieldCheck },
  { label: "Plain-language findings and what they mean", icon: FileText },
  { label: "A clear next step, and a conversation when you need one", icon: MessageSquare },
]

const PORTAL_TOOLS = [
  { title: "My tests & results", text: "See where each test is.", icon: ClipboardList, tint: "bg-emerald-100 text-emerald-600" },
  { title: "Reviewed results", text: "Read your findings and next step.", icon: FileText, tint: "bg-blue-100 text-[#0062F5]" },
  { title: "Message the clinical team", text: "Ask about a test or result.", icon: MessageSquare, tint: "bg-blue-100 text-[#0062F5]" },
  { title: "Payment and cover", text: "See every way to fund a check.", icon: Wallet, tint: "bg-sky-100 text-sky-600" },
]

const TRACKER_STAGES = ["Appointment arranged", "Sample collected", "Laboratory processing", "Clinical review", "Results available"]

const FAQS = [
  {
    q: "Do I need a referral?",
    a: "No. You can choose a check yourself. A clinician then reviews your details to make sure the tests are suitable, and will suggest a different route if another option would suit you better.",
  },
  {
    q: "When is the fee confirmed?",
    a: "The fee and the tests it includes are shown before you book. If further tests or treatment are recommended, they are explained, with any cost, before anything goes ahead.",
  },
  {
    q: "How will I receive my results?",
    a: "Your results appear in My tests & results once a clinician has reviewed them, with an explanation and the agreed next step. If a result needs a conversation, your clinician will arrange it with you.",
  },
  {
    q: "Is sexual health testing confidential?",
    a: "Yes. The Sexual Health Check is a private, paid service for adults aged 18 and over. You choose how you would like to be contacted, and your results are only shared with you.",
  },
  {
    q: "What if a result is delayed or a sample needs repeating?",
    a: "You'll see it straight away in your tracker, along with what happens next. If a new sample is needed, your clinical team will arrange it with you.",
  },
]

export function TestsHealthChecksContent() {
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans">
      <Navbar />

      <main className="flex-1">
        {/* 1. Hero */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
            <div className="lg:col-span-6 space-y-6">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">Tests & Health Checks</span>
              <h1 className="text-[34px] sm:text-[42px] lg:text-[50px] font-extrabold text-slate-900 tracking-tight leading-[1.08]">
                Know more about
                <br />
                your health.
              </h1>
              <p className="text-[15px] sm:text-[17px] text-slate-600 max-w-lg leading-relaxed">
                Clinician-led health checks and laboratory tests, with results explained clearly and a plan for what comes next.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href="#checks"
                  className="bg-[#0062F5] hover:bg-[#0052cc] text-white font-medium px-6 py-3.5 rounded-[4px] flex items-center gap-2 transition-all shadow-xs group"
                >
                  <Hospital className="w-4 h-4" />
                  <span>Explore health checks</span>
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </a>
                <Link
                  href={ROUTES.PORTAL.MY_TESTS}
                  className="border border-[#0062F5] text-[#0062F5] hover:bg-blue-50/50 font-medium px-6 py-3.5 rounded-[4px] flex items-center gap-2 transition-colors group"
                >
                  <span>View my tests & results</span>
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 relative max-w-lg mx-auto w-full lg:max-w-none">
              {/* A soft tint in the brand colours, offset behind the photo, so it sits into the page */}
              <div aria-hidden className="absolute inset-0 translate-x-3 translate-y-3 sm:translate-x-4 sm:translate-y-4 rounded-[28px] bg-gradient-to-br from-[#EAF2FE] to-[#E8F7EE]" />
              <div className="relative rounded-[28px] overflow-hidden shadow-[0_24px_60px_-28px_rgba(15,23,42,0.35)] ring-1 ring-black/5 aspect-[4/3] w-full">
                <Image
                  src="/images/landing/health-check-blood-pressure.webp"
                  alt="A nurse checking a smiling patient's blood pressure"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover object-[50%_45%]"
                />
                <div className="absolute bottom-5 right-5 bg-white/95 backdrop-blur-md py-2 px-4 rounded-full shadow-md border border-slate-100 flex items-center gap-2 text-xs font-semibold text-slate-800">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                    <ShieldCheck className="w-3 h-3" />
                  </span>
                  <span>Clinician-reviewed results</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. The checks */}
        <section id="checks" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 scroll-mt-24">
          <div className="mb-8">
            <h2 className="text-[22px] sm:text-[28px] font-extrabold text-slate-900 tracking-tight">Checks with a clear next step</h2>
            <p className="text-sm text-slate-500 mt-1">Choose a check, understand the process and get support with your results.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {CHECKS.map((check) => (
              <div
                key={check.title}
                className={`${check.tone === "green" ? "bg-[#EFF9F5] border-emerald-100" : "bg-[#EFF6FF] border-blue-100"} border rounded-2xl p-6 hover:shadow-md transition-shadow flex flex-col justify-between`}
              >
                <div>
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${check.tone === "green" ? "bg-emerald-50 text-emerald-600" : "bg-sky-50 text-sky-600"}`}
                  >
                    <check.icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{check.title}</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">{check.description}</p>
                </div>
                <Link href={check.href} className="mt-6 inline-flex items-center gap-1 text-xs font-semibold text-[#0062F5] hover:underline">
                  <span>Find out more</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* 3. How it works */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="bg-[#F0F7FD] border border-[#E4F0FB] rounded-3xl p-8 sm:p-12">
            <div className="mb-10">
              <h2 className="text-[22px] sm:text-[28px] font-extrabold text-slate-900 tracking-tight">From your check to your results</h2>
              <p className="text-sm text-slate-500 mt-1">A clear process, with a clinician involved at every important step.</p>
            </div>
            <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {STEPS.map((step, index) => (
                <li key={step.title} className="bg-white rounded-2xl p-6 border border-slate-100">
                  <div className="flex items-center justify-between mb-4">
                    <span className="w-7 h-7 rounded-full bg-blue-100 text-[#0062F5] font-bold text-xs flex items-center justify-center">
                      {index + 1}
                    </span>
                    <step.icon className="w-4 h-4 text-[#0062F5]" />
                  </div>
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900">{step.title}</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">{step.text}</p>
                </li>
              ))}
            </ol>
            <div className="mt-6 flex items-center gap-2 text-xs text-slate-500">
              <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>Fees, included tests and availability are confirmed before you book.</span>
            </div>
          </div>
        </section>

        {/* 4. Reviewed results */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 relative rounded-3xl overflow-hidden shadow-lg border border-slate-100 aspect-[4/3] w-full">
              <Image
                src="/images/landing/results-discussion.webp"
                alt="A clinician explaining results to a patient on a screen"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
            <div className="lg:col-span-6 space-y-6">
              <div>
                <h2 className="text-[22px] sm:text-[28px] font-extrabold text-slate-900 tracking-tight leading-tight">
                  Results you can understand and act on
                </h2>
                <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                  A number on its own rarely tells the whole story. Your clinician explains what your results mean for you and
                  agrees what happens next.
                </p>
              </div>
              <ul className="space-y-4 pt-2">
                {RESULT_POINTS.map((point) => (
                  <li key={point.label} className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-md bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                      <point.icon className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-slate-900">{point.label}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2">
                <Link
                  href={TESTS}
                  className="bg-[#0062F5] hover:bg-[#0052cc] text-white font-medium px-8 py-3.5 rounded-[4px] inline-flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  <span>Choose a health check</span>
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Private sexual health testing */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="bg-[#EFF9F5] border border-emerald-100 rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 p-8 sm:p-12 space-y-5">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">Paid service · Adults 18+</span>
              <h2 className="text-[22px] sm:text-[28px] font-extrabold text-slate-900 tracking-tight">Private sexual health testing</h2>
              <p className="text-sm text-slate-600 leading-relaxed max-w-xl">
                Private support, clear answers and a plan for what comes next. Choose a discreet way to be contacted and discuss the
                tests that are right for you with a clinician.
              </p>
              <ul className="space-y-2.5">
                {[
                  "Clinical suitability and exposure-history review",
                  "Chlamydia, gonorrhoea, HIV and syphilis tests considered for your needs",
                  "Urine, swab or blood samples as appropriate",
                  "Clinician-reviewed results and an agreed next step",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-slate-600">
                    <CheckCircle2 className="w-4 h-4 mt-0.5 text-emerald-600 shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
              <Link
                href={ROUTES.PORTAL.SEXUAL_HEALTH_CHECK}
                className="bg-[#0062F5] hover:bg-[#0052cc] text-white font-medium px-8 py-3.5 rounded-[4px] inline-flex items-center gap-1.5 transition-colors shadow-xs"
              >
                <span>About the Sexual Health Check</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="lg:col-span-5 relative min-h-56 lg:min-h-full">
              <Image
                src="/images/landing/supportive-hands.webp"
                alt="Two people holding hands in support"
                fill
                sizes="(max-width: 1024px) 100vw, 40vw"
                className="object-cover"
              />
            </div>
          </div>
        </section>

        {/* 6. Track every step */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="mb-8">
            <h2 className="text-[22px] sm:text-[28px] font-extrabold text-slate-900 tracking-tight">Follow every step in one place</h2>
            <p className="text-sm text-slate-500 mt-1">Track samples, read reviewed results and talk to the clinical team from your account.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {PORTAL_TOOLS.map((tool) => (
                <div
                  key={tool.title}
                  className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl flex items-center justify-between hover:bg-white hover:shadow-xs transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${tool.tint}`}>
                      <tool.icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-slate-900">{tool.title}</h3>
                      <p className="text-[10px] text-slate-400">{tool.text}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </div>
              ))}
            </div>

            {/* An illustration of the tracker in the patient app */}
            <div aria-hidden className="lg:col-span-5 bg-[#F0F7FD] border border-[#E4F0FB] rounded-3xl p-5 sm:p-6">
              <BrandLogo variant="health" href="#" size="sm" />
              <div className="mt-4 rounded-2xl border border-slate-100 bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-900">My tests & results</span>
                  <span className="rounded-md bg-blue-100 px-2 py-0.5 text-[9px] font-semibold text-[#0062F5]">In progress</span>
                </div>
                <ol className="mt-3 space-y-2.5">
                  {TRACKER_STAGES.map((stage, index) => (
                    <li key={stage} className="flex items-center gap-2.5">
                      <span
                        className={`w-3 h-3 rounded-full shrink-0 ${index < 2 ? "bg-emerald-600" : index === 2 ? "bg-[#0062F5] ring-4 ring-blue-100" : "bg-slate-200"}`}
                      />
                      <span className={`text-[10px] ${index <= 2 ? "font-semibold text-slate-800" : "text-slate-400"}`}>{stage}</span>
                    </li>
                  ))}
                </ol>
                <div className="mt-4 flex items-center gap-2 rounded-lg border border-slate-100 bg-slate-50 p-2">
                  <CalendarCheck className="h-3.5 w-3.5 text-[#0062F5]" />
                  <span className="text-[9px] text-slate-500">We&apos;ll let you know when your results are ready</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 7. FAQs */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5">
              <h2 className="text-[22px] sm:text-[28px] font-extrabold text-slate-900 tracking-tight">Frequently asked questions</h2>
              <p className="text-sm text-slate-500 mt-1">Quick answers to common questions.</p>
            </div>
            <div className="lg:col-span-7 space-y-3">
              {FAQS.map((faq, index) => {
                const isOpen = openFaq === index
                return (
                  <div key={faq.q} className="border border-slate-200 rounded-xl overflow-hidden transition-colors">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : index)}
                      className="w-full flex items-center justify-between p-4 text-left font-semibold text-xs sm:text-sm text-slate-900 hover:text-[#0062F5]"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0 ml-4 ${isOpen ? "rotate-180 text-[#0062F5]" : ""}`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-4 pt-1 text-xs text-slate-600 leading-relaxed border-t border-slate-100">{faq.a}</div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* 8. Bottom banner */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="bg-[#EFF6FF] border border-blue-100 rounded-3xl overflow-hidden grid grid-cols-1 sm:grid-cols-12 items-center">
            <div className="sm:col-span-8 p-8 sm:p-10 flex flex-col lg:flex-row items-center sm:items-start lg:items-center justify-between gap-6">
              <div className="space-y-2 text-center sm:text-left">
                <h2 className="text-[22px] sm:text-[28px] font-extrabold text-slate-900 tracking-tight">Ready to know more about your health?</h2>
                <p className="text-sm text-slate-600">Choosing a check doesn&apos;t commit you to booking.</p>
              </div>
              <Link
                href={TESTS}
                className="bg-[#0062F5] hover:bg-[#0052cc] text-white font-medium px-8 py-3.5 rounded-[4px] flex items-center gap-1.5 transition-colors shadow-xs shrink-0"
              >
                <span>Explore health checks</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="sm:col-span-4 relative h-40 sm:h-auto sm:min-h-36 sm:self-stretch w-full">
              <Image
                src="/images/landing/laboratory-processing.webp"
                alt="Laboratory staff processing samples"
                fill
                sizes="(max-width: 640px) 100vw, 33vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#EFF6FF] via-[#EFF6FF]/15 via-25% to-transparent to-45%" />
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
