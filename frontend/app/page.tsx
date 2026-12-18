"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { FullPageStatus } from "@/components/FullPageStatus";
import { useAuthStore } from "@/store/authStore";

export default function HomePage() {
  const router = useRouter();
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  useEffect(() => {
    if (!hasHydrated) return;
    router.replace(isAuthenticated ? "/dashboard" : "/login");
  }, [hasHydrated, isAuthenticated, router]);

  return <FullPageStatus message="Opening your workspace…" />;
}
