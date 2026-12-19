"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchDashboardRateLimit,
  fetchReportStatus,
  fetchReports,
  requestReportGeneration,
} from "@/lib/api";
import {
  classifyDashboardError,
  formatClockTime,
  getIsoWeek,
  type DashboardError,
  type DashboardRateLimit,
  type IsoWeek,
} from "@/lib/dashboard";
import {
  getReportStatusLabel,
  isReportInProgress,
  sortReportsNewest,
  type ReportStatus,
  type WeeklyReport,
} from "@/lib/reports";

const POLL_INTERVAL_MS = 2_000;
const POLL_MAX_ATTEMPTS = 45;
const POLL_MAX_FAILURES = 3;

import type { PollPauseReason } from "@/lib/reports";

export type { PollPauseReason };

export interface ReportActionFailure {
  week: IsoWeek;
  error: DashboardError;
}

function weekKey(week: IsoWeek): string {
  return `${week.weekNumber}-${week.year}`;
}

function mergeReport(
  reports: WeeklyReport[] | null,
  report: WeeklyReport
): WeeklyReport[] {
  const list = reports ?? [];
  const exists = list.some((item) => item.id === report.id);
  const next = exists
    ? list.map((item) => (item.id === report.id ? report : item))
    : [...list, report];
  return sortReportsNewest(next);
}

function makeStubReport(
  reportId: string,
  week: IsoWeek,
  status: ReportStatus,
  existing: WeeklyReport | undefined,
  nowIso: string
): WeeklyReport {
  return {
    id: reportId,
    weekNumber: week.weekNumber,
    year: week.year,
    summary: "",
    highlights: [],
    suggestions: [],
    score: 0,
    status,
    jobId: existing?.jobId ?? null,
    errorMessage: null,
    createdAt: existing?.createdAt ?? nowIso,
    updatedAt: nowIso,
  };
}

export function useReportsData() {
  const [currentWeek] = useState<IsoWeek>(() => getIsoWeek());
  const [reports, setReports] = useState<WeeklyReport[] | null>(null);
  const [listError, setListError] = useState<DashboardError | null>(null);
  const [listLoading, setListLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [rateLimit, setRateLimit] = useState<DashboardRateLimit | null>(null);
  const [rateLimitError, setRateLimitError] =
    useState<DashboardError | null>(null);
  const [rateLimitLoading, setRateLimitLoading] = useState(true);

  const [syncedAt, setSyncedAt] = useState<Date | null>(null);
  const [generatingWeek, setGeneratingWeek] = useState<IsoWeek | null>(null);
  const [actionFailure, setActionFailure] =
    useState<ReportActionFailure | null>(null);

  const [pollPaused, setPollPaused] = useState(false);
  const [pollPauseReason, setPollPauseReason] =
    useState<PollPauseReason | null>(null);
  const [pollError, setPollError] = useState<DashboardError | null>(null);
  const [pollEpoch, setPollEpoch] = useState(0);

  const [announcement, setAnnouncement] =
    useState("Loading weekly reports.");

  const reportsRef = useRef<WeeklyReport[] | null>(null);
  const listControllerRef = useRef<AbortController | undefined>(undefined);
  const rateControllerRef = useRef<AbortController | undefined>(undefined);
  const generateControllerRef = useRef<AbortController | undefined>(undefined);
  const pollAttemptsRef = useRef<Record<string, number>>({});
  const pollFailuresRef = useRef(0);

  useEffect(() => {
    reportsRef.current = reports;
  }, [reports]);

  const loadList = useCallback(
    async (initial = false) => {
      listControllerRef.current?.abort();
      const controller = new AbortController();
      listControllerRef.current = controller;

      try {
        const data = await fetchReports(controller.signal);
        if (controller.signal.aborted) return;
        const sorted = sortReportsNewest(data);
        setReports(sorted);
        setListError(null);
        setSelectedId((previous) => {
          if (previous && sorted.some((item) => item.id === previous)) {
            return previous;
          }
          const current = sorted.find(
            (item) =>
              item.weekNumber === currentWeek.weekNumber &&
              item.year === currentWeek.year
          );
          return current?.id ?? sorted[0]?.id ?? null;
        });
        const now = new Date();
        setSyncedAt(now);
        setAnnouncement(
          `Reports ${initial ? "loaded" : "updated"} at ${formatClockTime(now)}.`
        );
      } catch (error) {
        if (controller.signal.aborted) return;
        const classified = classifyDashboardError(error);
        setListError(classified);
        setAnnouncement(
          classified.kind === "reconnect"
            ? "GitHub rejected the saved access token. Reconnect GitHub to load reports."
            : "Couldn't load reports. Use Try again to retry."
        );
      } finally {
        if (listControllerRef.current === controller) {
          listControllerRef.current = undefined;
          setListLoading(false);
        }
      }
    },
    [currentWeek]
  );

  const loadRateLimit = useCallback(async () => {
    rateControllerRef.current?.abort();
    const controller = new AbortController();
    rateControllerRef.current = controller;

    try {
      const data = await fetchDashboardRateLimit(controller.signal);
      if (controller.signal.aborted) return;
      setRateLimit(data);
      setRateLimitError(null);
    } catch (error) {
      if (controller.signal.aborted) return;
      setRateLimit(null);
      setRateLimitError(classifyDashboardError(error));
    } finally {
      if (rateControllerRef.current === controller) {
        rateControllerRef.current = undefined;
        setRateLimitLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      void loadList(true);
      void loadRateLimit();
    });

    return () => {
      cancelled = true;
      const list = listControllerRef.current;
      listControllerRef.current = undefined;
      list?.abort();
      const rate = rateControllerRef.current;
      rateControllerRef.current = undefined;
      rate?.abort();
      const generate = generateControllerRef.current;
      generateControllerRef.current = undefined;
      generate?.abort();
    };
  }, [loadList, loadRateLimit]);

  const refreshAll = useCallback(() => {
    pollAttemptsRef.current = {};
    pollFailuresRef.current = 0;
    setPollPaused(false);
    setPollPauseReason(null);
    setPollError(null);
    setActionFailure(null);
    setPollEpoch((value) => value + 1);
    setAnnouncement("Refreshing reports.");
    setListLoading(true);
    setListError(null);
    setRateLimitLoading(true);
    void loadList();
    void loadRateLimit();
  }, [loadList, loadRateLimit]);

  const selectReport = useCallback((id: string) => {
    setSelectedId(id);
  }, []);

  const generateForWeek = useCallback(
    async (weekNumber: number, year: number) => {
      if (generatingWeek) return;

      const week: IsoWeek = { weekNumber, year };
      generateControllerRef.current?.abort();
      const controller = new AbortController();
      generateControllerRef.current = controller;

      setGeneratingWeek(week);
      setActionFailure(null);
      setAnnouncement(`Queuing Week ${weekNumber} report.`);

      try {
        const result = await requestReportGeneration(
          weekNumber,
          year,
          controller.signal
        );
        if (controller.signal.aborted) return;

        const nowIso = new Date().toISOString();
        const existing = reportsRef.current?.find(
          (item) => item.id === result.reportId
        );
        const stub = makeStubReport(
          result.reportId,
          week,
          result.status,
          existing,
          nowIso
        );
        if (result.kind === "queued") stub.jobId = result.jobId;

        setReports((previous) => mergeReport(previous, stub));
        setSelectedId(result.reportId);
        pollAttemptsRef.current[result.reportId] = 0;
        pollFailuresRef.current = 0;
        setPollPaused(false);
        setPollPauseReason(null);
        setPollError(null);

        if (result.kind === "existing") {
          setAnnouncement(
            `Week ${weekNumber} report is already ${getReportStatusLabel(
              result.status
            ).toLowerCase()}.`
          );
        } else {
          setAnnouncement(
            `Week ${weekNumber} report queued. Writing starts in the background.`
          );
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        const classified = classifyDashboardError(error);
        setActionFailure({ week, error: classified });
        setAnnouncement(
          classified.kind === "reconnect"
            ? "GitHub rejected the saved access token. Reconnect GitHub to generate reports."
            : `Couldn't start the Week ${weekNumber} report. Try again.`
        );
      } finally {
        if (generateControllerRef.current === controller) {
          generateControllerRef.current = undefined;
          setGeneratingWeek(null);
        }
      }
    },
    [generatingWeek]
  );

  const activeReports =
    reports?.filter((report) => isReportInProgress(report.status)) ?? [];
  const activeKey = activeReports.map((report) => report.id).join("|");

  useEffect(() => {
    if (!activeKey || pollPaused) return;

    const ids = activeKey.split("|");
    const controller = new AbortController();
    let timer: number | null = null;
    let cancelled = false;

    const tick = async () => {
      if (cancelled) return;
      let stop = false;

      const pollable = ids.filter(
        (id) => (pollAttemptsRef.current[id] ?? 0) < POLL_MAX_ATTEMPTS
      );
      if (pollable.length === 0) {
        setPollPaused(true);
        setPollPauseReason("timeout");
        setPollError(null);
        setAnnouncement(
          "Report generation is still running in the background. Refresh to check again."
        );
        return;
      }

      for (const id of pollable) {
        pollAttemptsRef.current[id] = (pollAttemptsRef.current[id] ?? 0) + 1;
      }

      try {
        const settled = await Promise.allSettled(
          pollable.map((id) => fetchReportStatus(id, controller.signal))
        );
        if (cancelled || controller.signal.aborted) return;

        const updated: WeeklyReport[] = [];
        let lastError: DashboardError | null = null;
        for (const result of settled) {
          if (result.status === "fulfilled") {
            updated.push(result.value);
          } else {
            lastError = classifyDashboardError(result.reason);
          }
        }

        if (updated.length > 0) {
          pollFailuresRef.current = 0;
          const previousById = new Map(
            (reportsRef.current ?? []).map((item) => [item.id, item])
          );
          let nextAnnouncement: string | null = null;

          for (const report of updated) {
            const previous = previousById.get(report.id);
            if (!previous || previous.status === report.status) continue;
            if (report.status === "PROCESSING") {
              nextAnnouncement = `Week ${report.weekNumber} report is being written.`;
            } else if (report.status === "COMPLETED") {
              nextAnnouncement = `Week ${report.weekNumber} report is ready to read.`;
            } else if (report.status === "FAILED") {
              nextAnnouncement = `Week ${report.weekNumber} report failed to generate. Try again to queue a new one.`;
            }
          }

          setReports((previous) => {
            let next = previous ?? [];
            for (const report of updated) {
              next = mergeReport(next, report);
            }
            return next;
          });

          if (nextAnnouncement) setAnnouncement(nextAnnouncement);
        } else if (lastError) {
          pollFailuresRef.current += 1;
          if (pollFailuresRef.current >= POLL_MAX_FAILURES) {
            setPollPaused(true);
            setPollPauseReason("error");
            setPollError(lastError);
            setAnnouncement(
              "Couldn't check report progress. Check your connection, then refresh."
            );
            stop = true;
          }
        }
      } catch (error) {
        if (cancelled || controller.signal.aborted) return;
        pollFailuresRef.current += 1;
        if (pollFailuresRef.current >= POLL_MAX_FAILURES) {
          setPollPaused(true);
          setPollPauseReason("error");
          setPollError(classifyDashboardError(error));
          setAnnouncement(
            "Couldn't check report progress. Check your connection, then refresh."
          );
          stop = true;
        }
      }

      if (!cancelled && !stop && !controller.signal.aborted) {
        timer = window.setTimeout(() => void tick(), POLL_INTERVAL_MS);
      }
    };

    timer = window.setTimeout(() => void tick(), POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      controller.abort();
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [activeKey, pollPaused, pollEpoch]);

  const selectedReport =
    reports?.find((report) => report.id === selectedId) ?? null;
  const currentReport =
    reports?.find(
      (report) =>
        report.weekNumber === currentWeek.weekNumber &&
        report.year === currentWeek.year
    ) ?? null;

  const isGenerating = generatingWeek !== null;
  const currentWeekKey = weekKey(currentWeek);
  const currentActionError =
    actionFailure && weekKey(actionFailure.week) === currentWeekKey
      ? actionFailure.error
      : null;

  return {
    currentWeek,
    reports,
    listError,
    listLoading,
    rateLimit,
    rateLimitError,
    rateLimitLoading,
    syncedAt,
    selectedId,
    selectedReport,
    currentReport,
    generatingWeek,
    isGenerating,
    actionFailure,
    currentActionError,
    pollPaused,
    pollPauseReason,
    pollError,
    announcement,
    selectReport,
    refreshAll,
    generateForWeek,
  };
}
