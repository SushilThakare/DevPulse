"use client";

import { useState, type ComponentType, type SVGProps } from "react";
import {
  ActivityIcon,
  ChevronDownIcon,
  CommentIcon,
  CommitIcon,
  ForkIcon,
  IssueIcon,
  PullRequestIcon,
  ReleaseIcon,
  RepoIcon,
  ReviewIcon,
  StarIcon,
} from "@/components/Icons";
import type { ResourceState } from "@/hooks/useDashboardData";
import {
  formatAbsoluteTime,
  formatRelativeTime,
  getActivityMeta,
  type ActivityIconName,
  type DashboardEvent,
} from "@/lib/dashboard";
import { Panel, PanelEmpty, PanelErrorBody, SkeletonBar } from "./Panel";

const INITIAL_VISIBLE = 10;

const ACTIVITY_ICONS: Record<
  ActivityIconName,
  ComponentType<SVGProps<SVGSVGElement>>
> = {
  commit: CommitIcon,
  pullRequest: PullRequestIcon,
  issue: IssueIcon,
  comment: CommentIcon,
  review: ReviewIcon,
  star: StarIcon,
  fork: ForkIcon,
  repo: RepoIcon,
  release: ReleaseIcon,
  activity: ActivityIcon,
};

interface ActivityFeedProps {
  state: ResourceState<DashboardEvent[]>;
  onRetry: () => void;
}

export function ActivityFeed({ state, onRetry }: ActivityFeedProps) {
  const [expanded, setExpanded] = useState(false);
  const events = state.data;
  const isLoading = state.loading && !events;

  if (state.error) {
    return (
      <Panel
        id="activity-heading"
        title="Recent activity"
        loading={state.loading}
      >
        <PanelErrorBody
          error={state.error}
          subject="recent activity"
          onRetry={onRetry}
        />
      </Panel>
    );
  }

  if (isLoading || !events) {
    return (
      <Panel
        id="activity-heading"
        title="Recent activity"
        loading
        meta={<SkeletonBar className="h-3 w-16" />}
      >
        <div
          aria-hidden="true"
          className="divide-y divide-line border-t border-line"
        >
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3 px-5 py-3.5 sm:px-6">
              <SkeletonBar className="size-8 shrink-0 rounded-lg" />
              <SkeletonBar
                className={`h-3.5 min-w-0 ${index % 2 === 0 ? "w-3/4" : "w-3/5"}`}
              />
              <SkeletonBar className="ml-auto h-3 w-12 shrink-0" />
            </div>
          ))}
        </div>
      </Panel>
    );
  }

  const visibleEvents = expanded ? events : events.slice(0, INITIAL_VISIBLE);
  const hasMore = events.length > INITIAL_VISIBLE;

  return (
    <Panel
      id="activity-heading"
      title="Recent activity"
      loading={state.loading}
      meta={`${events.length} ${events.length === 1 ? "event" : "events"}`}
    >
      {events.length === 0 ? (
        <PanelEmpty
          icon={ActivityIcon}
          title="No recent GitHub events"
          body="Push a commit, open a pull request, or star a repository, then refresh."
        />
      ) : (
        <>
          <ol
            id="activity-list"
            className="divide-y divide-line border-t border-line"
          >
            {visibleEvents.map((event) => {
              const meta = getActivityMeta(event.type);
              const EventIcon = ACTIVITY_ICONS[meta.icon];
              return (
                <li
                  key={event.id}
                  className="flex items-start gap-3 px-5 py-3.5 sm:px-6"
                >
                  <span
                    aria-hidden="true"
                    className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-line bg-raised text-muted"
                  >
                    <EventIcon className="size-4" />
                  </span>
                  <p className="min-w-0 flex-1 text-sm leading-relaxed text-foreground">
                    {event.repo ? (
                      <>
                        {meta.verb}{" "}
                        <span className="font-mono text-[13px] font-medium [overflow-wrap:anywhere]">
                          {event.repo}
                        </span>
                      </>
                    ) : (
                      "GitHub activity"
                    )}
                  </p>
                  <time
                    dateTime={event.createdAt}
                    title={formatAbsoluteTime(event.createdAt)}
                    className="mt-0.5 shrink-0 whitespace-nowrap font-mono text-[11px] text-muted tabular-nums"
                  >
                    {formatRelativeTime(event.createdAt)}
                  </time>
                </li>
              );
            })}
          </ol>

          {hasMore ? (
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line px-5 py-2 sm:px-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                Showing {visibleEvents.length} of {events.length}
              </p>
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls="activity-list"
                onClick={() => setExpanded((value) => !value)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-foreground transition-colors duration-150 hover:bg-raised"
              >
                {expanded ? "Show fewer" : "Show all"}
                <ChevronDownIcon
                  className={`size-4 transition-transform duration-150 ${
                    expanded ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>
          ) : null}
        </>
      )}
    </Panel>
  );
}
