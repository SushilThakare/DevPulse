"use client";

import { useEffect, useRef } from "react";
import { useAuthStore } from "@/store/authStore";

/**
 * Triggers persisted auth rehydration once after mount. Rendering this in the
 * root layout keeps server HTML and the first client render identical.
 */
export function StoreHydrator() {
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void useAuthStore.persist.rehydrate();
  }, []);

  return null;
}
