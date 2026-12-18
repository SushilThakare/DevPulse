import { DashboardPlaceholder } from "@/components/DashboardPlaceholder";

// Auth-gated placeholder: the layout renders a checking-session state until
// hydration completes, so this segment is intentionally not prerendered in
// the unauthenticated shell.
export const instant = false;

export default function DashboardPage() {
  return <DashboardPlaceholder />;
}
