"use client" // Error boundaries must be Client Components

import { useEffect } from "react"

// Replaces the root layout when it fails, so it brings its own document and plain inline styles
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#F8FAFC", fontFamily: "system-ui, sans-serif", color: "#0F172A" }}>
        <title>Something went wrong | LifeCome Health</title>
        <main style={{ maxWidth: 480, margin: "0 16px", padding: 32, background: "#FFFFFF", border: "1px solid #F1F5F9", borderRadius: 24, textAlign: "center" }}>
          <h1 style={{ fontSize: 28, margin: "0 0 12px" }}>Something went wrong</h1>
          <p style={{ fontSize: 14, color: "#64748B", lineHeight: 1.6, margin: "0 0 24px" }}>
            LifeCome Health didn&apos;t load. Please try again in a moment.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{ background: "#0062F5", color: "#FFFFFF", border: 0, borderRadius: 4, padding: "12px 24px", fontSize: 14, fontWeight: 500, cursor: "pointer" }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  )
}
