import { ReportsView } from "@/components/reports/ReportsView";

// Auth-gated reports desk: the dashboard layout renders a session-check state
// until hydration completes, so this segment is not prerendered unauthenticated.
export const instant = false;

export default function ReportsPage() {
  return <ReportsView />;
}
