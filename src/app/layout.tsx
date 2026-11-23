import type { Metadata } from "next"
import "./globals.css"
import "./dark-theme.css"
import { AccessibilityPreferences } from "@/components/common/AccessibilityPreferences"
import { AuthProvider } from "@/context/AuthContext"
import { ACCESSIBILITY_SCRIPT } from "@/lib/accessibility"

export const metadata: Metadata = {
  title: "LifeCome Health | Your health. Your care. One place.",
  description:
    // INSURANCE PAUSED: was "GP appointments, everyday wellbeing, professional care and insurance support — connected around you."
    "GP appointments, everyday wellbeing, professional care and health checks — connected around you.",
  // The favicon is app/icon.svg, which Next.js links automatically
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    // The inline script adds the saved display preferences to <html> before React hydrates
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: ACCESSIBILITY_SCRIPT }} />
      </head>
      <body className="antialiased min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans">
        <AccessibilityPreferences />
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  )
}
