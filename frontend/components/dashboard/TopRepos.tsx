import {
  ExternalLinkIcon,
  RepoIcon,
  StarIcon,
} from "@/components/Icons";
import type { ResourceState } from "@/hooks/useDashboardData";
import { formatNumber, type DashboardRepo } from "@/lib/dashboard";
import { Panel, PanelEmpty, PanelErrorBody, SkeletonBar } from "./Panel";

interface TopReposProps {
  state: ResourceState<DashboardRepo[]>;
  onRetry: () => void;
}

export function TopRepos({ state, onRetry }: TopReposProps) {
  const repos = state.data;
  const isLoading = state.loading && !repos;

  if (state.error) {
    return (
      <Panel
        id="repos-heading"
        title="Top repositories"
        loading={state.loading}
      >
        <PanelErrorBody
          error={state.error}
          subject="top repositories"
          onRetry={onRetry}
        />
      </Panel>
    );
  }

  if (isLoading || !repos) {
    return (
      <Panel id="repos-heading" title="Top repositories" loading meta="By stars">
        <div
          aria-hidden="true"
          className="divide-y divide-line border-t border-line"
        >
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3 px-5 py-3 sm:px-6">
              <SkeletonBar className="h-3 w-4 shrink-0" />
              <div className="min-w-0 flex-1 space-y-2">
                <SkeletonBar
                  className={`h-3.5 ${index % 2 === 0 ? "w-1/2" : "w-2/3"}`}
                />
                <SkeletonBar className="h-2.5 w-16" />
              </div>
              <SkeletonBar className="h-3 w-8 shrink-0" />
            </div>
          ))}
        </div>
      </Panel>
    );
  }

  return (
    <Panel
      id="repos-heading"
      title="Top repositories"
      loading={state.loading}
      meta="By stars"
    >
      {repos.length === 0 ? (
        <PanelEmpty
          icon={RepoIcon}
          title="No repositories yet"
          body="Push to a repository on GitHub, then refresh to build this list."
        />
      ) : (
        <ol className="overflow-hidden rounded-b-[13px] border-t border-line">
          {repos.map((repo, index) => (
            <li key={`${repo.name}-${repo.url}`} className="border-b border-line last:border-b-0">
              <a
                href={repo.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex min-h-[56px] items-center gap-3 px-5 py-3 transition-colors duration-150 hover:bg-raised sm:px-6 focus-visible:[outline-offset:-3px]"
              >
                <span
                  aria-hidden="true"
                  className="w-5 shrink-0 font-mono text-[11px] text-muted tabular-nums"
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    title={repo.name}
                    className="block truncate text-sm font-medium text-foreground"
                  >
                    {repo.name}
                  </span>
                  <span className="mt-0.5 block truncate font-mono text-[11px] text-muted">
                    {repo.language ?? "No language"}
                  </span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-xs text-foreground tabular-nums">
                  <StarIcon className="size-3.5 text-muted" />
                  {formatNumber(repo.stars)}
                  <span className="sr-only"> stars</span>
                </span>
                <ExternalLinkIcon className="size-3.5 shrink-0 text-muted transition-colors group-hover:text-foreground" />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}
