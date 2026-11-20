import { PortalShell } from "@/components/portal/PortalShell"
import { ActiveCallProvider } from "@/components/portal/video/ActiveCall"

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <ActiveCallProvider>
      <PortalShell>{children}</PortalShell>
    </ActiveCallProvider>
  )
}
