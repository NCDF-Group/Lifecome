import { PortalShell } from "@/components/portal/PortalShell"
import { ActiveCallProvider } from "@/components/portal/video/ActiveCall"
import { TeamCallHost } from "@/components/portal/video/TeamCall"

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <ActiveCallProvider>
      <PortalShell>{children}</PortalShell>
      <TeamCallHost />
    </ActiveCallProvider>
  )
}
