"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchDashboardActivity,
  fetchDashboardRateLimit,
  fetchDashboardRepos,
  fetchDashboardStats,
} from "@/lib/api";
import {
  classifyDashboardError,
  type DashboardError,
  type DashboardEvent,
  type DashboardRateLimit,
  type DashboardRepo,
  type DashboardStats,
} from "@/lib/dashboard";

export interface ResourceState<T> {
  data: T | null;
  error: DashboardError | null;
  loading: boolean;
}

export interface DashboardResources {
  stats: ResourceState<DashboardStats>;
  activity: ResourceState<DashboardEvent[]>;
  repos: ResourceState<DashboardRepo[]>;
  rateLimit: ResourceState<DashboardRateLimit>;
}

export type ResourceKey = keyof DashboardResources;

const INITIAL_RESOURCES: DashboardResources = {
  stats: { data: null, error: null, loading: true },
  activity: { data: null, error: null, loading: true },
  repos: { data: null, error: null, loading: true },
  rateLimit: { data: null, error: null, loading: true },
};

const RESOURCE_KEYS: ResourceKey[] = [
  "stats",
  "activity",
  "repos",
  "rateLimit",
];

const FETCHERS: {
  [K in ResourceKey]: (signal: AbortSignal) => Promise<DashboardResources[K]["data"]>;
} = {
  stats: fetchDashboardStats,
  activity: fetchDashboardActivity,
  repos: fetchDashboardRepos,
  rateLimit: fetchDashboardRateLimit,
};

export function useDashboardData() {
  const [resources, setResources] =
    useState<DashboardResources>(INITIAL_RESOURCES);
  const [syncedAt, setSyncedAt] = useState<Date | null>(null);
  const controllersRef = useRef<
    Partial<Record<ResourceKey, AbortController>>
  >({});

  const runRequest = useCallback(async (key: ResourceKey, markLoading: boolean) => {
    controllersRef.current[key]?.abort();
    const controller = new AbortController();
    controllersRef.current[key] = controller;

    if (markLoading) {
      setResources((prev) => ({
        ...prev,
        [key]: { ...prev[key], loading: true, error: null },
      }));
    }

    try {
      const data = await FETCHERS[key](controller.signal);
      if (controller.signal.aborted) return;
      setResources((prev) => ({
        ...prev,
        [key]: { data, error: null, loading: false },
      }));
      setSyncedAt(new Date());
    } catch (error) {
      if (controller.signal.aborted) return;
      setResources((prev) => ({
        ...prev,
        [key]: {
          data: null,
          error: classifyDashboardError(error),
          loading: false,
        },
      }));
    } finally {
      if (controllersRef.current[key] === controller) {
        delete controllersRef.current[key];
      }
    }
  }, []);

  useEffect(() => {
    const controllers = controllersRef.current;
    for (const key of RESOURCE_KEYS) {
      void runRequest(key, false);
    }

    return () => {
      for (const key of RESOURCE_KEYS) {
        controllers[key]?.abort();
        delete controllers[key];
      }
    };
  }, [runRequest]);

  const refreshAll = useCallback(() => {
    for (const key of RESOURCE_KEYS) {
      void runRequest(key, true);
    }
  }, [runRequest]);

  const retry = useCallback(
    (key: ResourceKey) => {
      void runRequest(key, true);
    },
    [runRequest]
  );

  return { resources, syncedAt, refreshAll, retry };
}
