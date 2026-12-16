"use client";

import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  BriefcaseBusiness,
  ChevronLeft,
  ChevronRight,
  Columns3,
  List,
  Loader2,
  Plus,
  Search,
  SearchX,
  X,
} from "lucide-react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { apiRequest } from "../../auth/lib/api";
import { ApplicationKanban } from "./application-kanban";
import { ApplicationTable } from "./application-table";
import {
  APPLICATION_QUERY_KEY,
  APPLICATION_STATUSES,
  EMPLOYMENT_TYPES,
  WORK_ARRANGEMENTS,
  employmentLabel,
  type Application,
  statusLabel,
  type ApplicationPage,
  type ApplicationSortField,
  type ApplicationSortOrder,
  type ApplicationStatus,
  type EmploymentType,
  type WorkArrangement,
  workArrangementLabel,
} from "../types";

type ApplicationView = "table" | "board";

interface ApplicationFilters {
  search: string;
  status: ApplicationStatus | "";
  employmentType: EmploymentType | "";
  workArrangement: WorkArrangement | "";
  sortBy: ApplicationSortField;
  sortOrder: ApplicationSortOrder;
}

function applicationParams(
  filters: ApplicationFilters,
  page: number,
  pageSize: number,
): URLSearchParams {
  const params = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
    sort_by: filters.sortBy,
    sort_order: filters.sortOrder,
  });
  if (filters.search.trim()) params.set("search", filters.search.trim());
  if (filters.status) params.set("status", filters.status);
  if (filters.employmentType) {
    params.set("employment_type", filters.employmentType);
  }
  if (filters.workArrangement) {
    params.set("work_arrangement", filters.workArrangement);
  }
  return params;
}

function ApplicationEmptyState({
  filtered,
  onClearFilters,
}: {
  filtered: boolean;
  onClearFilters: () => void;
}) {
  return (
    <EmptyState
      action={
        filtered ? (
          <Button onClick={onClearFilters} size="md" type="button" variant="outline">
            Clear all filters
          </Button>
        ) : (
          <Link
            className={buttonVariants({ size: "md" })}
            href="/app/applications/new"
          >
            <Plus aria-hidden="true" className="size-4" />
            Add your first application
          </Link>
        )
      }
      description={
        filtered
          ? "Try changing or clearing your filters to see more applications."
          : "Add an opportunity to start organizing your job search."
      }
      icon={
        filtered ? (
          <SearchX aria-hidden="true" className="size-4" />
        ) : (
          <BriefcaseBusiness aria-hidden="true" className="size-4" />
        )
      }
      title={
        filtered
          ? "No applications match these filters."
          : "No applications yet"
      }
    />
  );
}

function ApplicationLoadingState() {
  return (
    <div
      className="flex items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 py-12"
      role="status"
    >
      <Loader2
        aria-hidden="true"
        className="size-4 animate-spin text-secondary"
      />
      <p className="text-sm text-secondary">Loading applications...</p>
    </div>
  );
}

function ApplicationErrorState({
  isRetrying,
  onRetry,
}: {
  isRetrying: boolean;
  onRetry: () => void;
}) {
  return (
    <div
      className="rounded-xl border border-border bg-white px-6 py-10 text-center"
      role="alert"
    >
      <h2 className="text-base font-semibold text-foreground">
        Unable to load applications.
      </h2>
      <p className="mt-1.5 text-sm leading-6 text-secondary">
        Please check your connection and try again.
      </p>
      <Button
        className="mt-4"
        loading={isRetrying}
        onClick={onRetry}
        size="sm"
        type="button"
        variant="outline"
      >
        Try again
      </Button>
    </div>
  );
}

function ActiveFilterChip({
  label,
  onRemove,
  removeLabel,
}: {
  label: string;
  onRemove: () => void;
  removeLabel: string;
}) {
  return (
    <span className="inline-flex max-w-full items-center gap-1 rounded-full border border-primary/20 bg-primary-light py-1 pl-2.5 pr-1 text-xs font-medium text-primary">
      <span className="max-w-[220px] truncate">{label}</span>
      <button
        aria-label={removeLabel}
        className="inline-flex size-5 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        onClick={onRemove}
        type="button"
      >
        <X aria-hidden="true" className="size-3" />
      </button>
    </span>
  );
}

export function ApplicationsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ApplicationStatus | "">("");
  const [employmentType, setEmploymentType] = useState<EmploymentType | "">("");
  const [workArrangement, setWorkArrangement] =
    useState<WorkArrangement | "">("");
  const [sortBy, setSortBy] = useState<ApplicationSortField>("created_at");
  const [sortOrder, setSortOrder] = useState<ApplicationSortOrder>("desc");
  const [page, setPage] = useState(1);
  const [view, setView] = useState<ApplicationView>("table");
  const filters: ApplicationFilters = {
    search,
    status,
    employmentType,
    workArrangement,
    sortBy,
    sortOrder,
  };

  const tableQuery = useQuery<ApplicationPage>({
    queryKey: [...APPLICATION_QUERY_KEY, "table", filters, page],
    queryFn: async () => {
      const response = await apiRequest<ApplicationPage>(
        `/applications?${applicationParams(filters, page, 20).toString()}`,
      );
      return response.data;
    },
    enabled: view === "table",
    retry: false,
  });

  const boardQuery = useInfiniteQuery({
    queryKey: [...APPLICATION_QUERY_KEY, "board", filters],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const response = await apiRequest<ApplicationPage>(
        `/applications?${applicationParams(filters, pageParam, 50).toString()}`,
      );
      return response.data;
    },
    getNextPageParam: (lastPage) =>
      lastPage.page * lastPage.page_size < lastPage.total
        ? lastPage.page + 1
        : undefined,
    enabled: view === "board",
    retry: false,
  });

  const hasFilters = Boolean(
    search.trim() || status || employmentType || workArrangement,
  );
  const boardApplications: Application[] =
    boardQuery.data?.pages.flatMap((result) => result.items) ?? [];
  const boardStatusCounts = boardQuery.data?.pages[0]?.status_counts;
  const boardTotal = boardStatusCounts
    ? Object.values(boardStatusCounts).reduce((total, count) => total + count, 0)
    : null;
  const pageCount = tableQuery.data
    ? Math.ceil(tableQuery.data.total / tableQuery.data.page_size)
    : 0;
  const resultTotal =
    view === "table"
      ? tableQuery.isSuccess
        ? tableQuery.data.total
        : null
      : boardQuery.isSuccess
        ? boardTotal
        : null;
  const resultSummary =
    resultTotal === null
      ? null
      : `${resultTotal} ${resultTotal === 1 ? "application" : "applications"}${hasFilters ? " matching your filters" : ""}`;

  function clearFilters() {
    setSearch("");
    setStatus("");
    setEmploymentType("");
    setWorkArrangement("");
    setPage(1);
  }

  return (
    <PageContainer className="space-y-6 sm:space-y-8" width="wide">
      <PageHeader
        actions={
          <Link
            className={buttonVariants({ size: "md" })}
            href="/app/applications/new"
          >
            <Plus aria-hidden="true" className="size-4" />
            Add application
          </Link>
        }
        description="Review your opportunities in a list or by application status."
        title="Applications"
      />

      <section
        aria-label="Application filters"
        className="rounded-xl border border-border bg-white p-4 sm:p-5"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_200px_170px]">
          <div className="sm:col-span-2 lg:col-span-1">
            <label
              className="mb-1.5 block text-xs font-medium text-secondary"
              htmlFor="applications-search"
            >
              Search
            </label>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                aria-label="Search applications"
                className="pl-9"
                id="applications-search"
                onChange={(event) => {
                  setPage(1);
                  setSearch(event.target.value);
                }}
                placeholder="Search title or company"
                type="search"
                value={search}
              />
            </div>
          </div>
          <div>
            <label
              className="mb-1.5 block text-xs font-medium text-secondary"
              htmlFor="applications-sort-by"
            >
              Sort by
            </label>
            <Select
              aria-label="Sort applications"
              id="applications-sort-by"
              onChange={(event) => {
                setPage(1);
                setSortBy(event.target.value as ApplicationSortField);
              }}
              value={sortBy}
            >
              <option value="created_at">Date created</option>
              <option value="updated_at">Recently updated</option>
              <option value="date_applied">Application date</option>
            </Select>
          </div>
          <div>
            <span
              aria-hidden="true"
              className="mb-1.5 block text-xs font-medium text-secondary"
            >
              Order
            </span>
            <Button
              aria-label={`Sort ${sortOrder === "desc" ? "ascending" : "descending"}`}
              className="w-full"
              onClick={() => {
                setPage(1);
                setSortOrder((current) =>
                  current === "desc" ? "asc" : "desc",
                );
              }}
              type="button"
              variant="outline"
            >
              {sortOrder === "desc" ? (
                <ArrowDown aria-hidden="true" className="size-4" />
              ) : (
                <ArrowUp aria-hidden="true" className="size-4" />
              )}
              <span className="truncate">
                {sortOrder === "desc" ? "Newest first" : "Oldest first"}
              </span>
            </Button>
          </div>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div>
            <label
              className="mb-1.5 block text-xs font-medium text-secondary"
              htmlFor="applications-status"
            >
              Status
            </label>
            <Select
              aria-label="Filter by status"
              id="applications-status"
              onChange={(event) => {
                setPage(1);
                setStatus(event.target.value as ApplicationStatus | "");
              }}
              value={status}
            >
              <option value="">All statuses</option>
              {APPLICATION_STATUSES.map((item) => (
                <option key={item} value={item}>
                  {statusLabel(item)}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label
              className="mb-1.5 block text-xs font-medium text-secondary"
              htmlFor="applications-employment-type"
            >
              Employment type
            </label>
            <Select
              aria-label="Filter by employment type"
              id="applications-employment-type"
              onChange={(event) => {
                setPage(1);
                setEmploymentType(event.target.value as EmploymentType | "");
              }}
              value={employmentType}
            >
              <option value="">All employment types</option>
              {EMPLOYMENT_TYPES.map((item) => (
                <option key={item} value={item}>
                  {employmentLabel(item)}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label
              className="mb-1.5 block text-xs font-medium text-secondary"
              htmlFor="applications-work-arrangement"
            >
              Work arrangement
            </label>
            <Select
              aria-label="Filter by work arrangement"
              id="applications-work-arrangement"
              onChange={(event) => {
                setPage(1);
                setWorkArrangement(event.target.value as WorkArrangement | "");
              }}
              value={workArrangement}
            >
              <option value="">All work arrangements</option>
              {WORK_ARRANGEMENTS.map((item) => (
                <option key={item} value={item}>
                  {workArrangementLabel(item)}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {hasFilters && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
            <span className="text-xs font-medium text-secondary">
              Active filters
            </span>
            {search.trim() && (
              <ActiveFilterChip
                label={`Search: ${search.trim()}`}
                onRemove={() => {
                  setPage(1);
                  setSearch("");
                }}
                removeLabel="Clear search filter"
              />
            )}
            {status && (
              <ActiveFilterChip
                label={`Status: ${statusLabel(status)}`}
                onRemove={() => {
                  setPage(1);
                  setStatus("");
                }}
                removeLabel="Clear status filter"
              />
            )}
            {employmentType && (
              <ActiveFilterChip
                label={`Employment: ${employmentLabel(employmentType)}`}
                onRemove={() => {
                  setPage(1);
                  setEmploymentType("");
                }}
                removeLabel="Clear employment type filter"
              />
            )}
            {workArrangement && (
              <ActiveFilterChip
                label={`Work arrangement: ${workArrangementLabel(workArrangement)}`}
                onRemove={() => {
                  setPage(1);
                  setWorkArrangement("");
                }}
                removeLabel="Clear work arrangement filter"
              />
            )}
            <button
              className="ml-auto rounded text-xs font-medium text-primary transition-colors hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              onClick={clearFilters}
              type="button"
            >
              Clear filters
            </button>
          </div>
        )}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-secondary">
          {resultSummary ?? "Search and filters apply to both views."}
        </p>
        <div
          aria-label="Application view"
          className="inline-flex rounded-lg border border-border bg-white p-1"
          role="group"
        >
          <button
            aria-pressed={view === "table"}
            className={cn(
              "inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
              view === "table"
                ? "bg-primary-light text-primary"
                : "text-secondary hover:bg-subtle hover:text-foreground",
            )}
            onClick={() => setView("table")}
            type="button"
          >
            <List aria-hidden="true" className="size-4" />
            List
          </button>
          <button
            aria-pressed={view === "board"}
            className={cn(
              "inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
              view === "board"
                ? "bg-primary-light text-primary"
                : "text-secondary hover:bg-subtle hover:text-foreground",
            )}
            onClick={() => setView("board")}
            type="button"
          >
            <Columns3 aria-hidden="true" className="size-4" />
            Kanban
          </button>
        </div>
      </div>

      <section aria-label="Applications" aria-live="polite">
        {view === "table" && tableQuery.isLoading && (
          <ApplicationLoadingState />
        )}
        {view === "table" && tableQuery.isError && (
          <ApplicationErrorState
            isRetrying={tableQuery.isFetching}
            onRetry={() => {
              void tableQuery.refetch();
            }}
          />
        )}
        {view === "table" &&
          tableQuery.isSuccess &&
          tableQuery.data.items.length === 0 && (
            <ApplicationEmptyState
              filtered={hasFilters}
              onClearFilters={clearFilters}
            />
          )}
        {view === "table" &&
          tableQuery.isSuccess &&
          tableQuery.data.items.length > 0 && (
            <>
              <ApplicationTable applications={tableQuery.data.items} />
              {tableQuery.data.total > tableQuery.data.page_size && (
                <nav
                  aria-label="Application pages"
                  className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <p className="text-sm text-secondary">
                    Page {tableQuery.data.page} of {pageCount}
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      disabled={tableQuery.data.page <= 1}
                      onClick={() => setPage((current) => current - 1)}
                      type="button"
                      variant="outline"
                    >
                      <ChevronLeft aria-hidden="true" className="size-4" />
                      Previous
                    </Button>
                    <Button
                      disabled={tableQuery.data.page >= pageCount}
                      onClick={() => setPage((current) => current + 1)}
                      type="button"
                      variant="outline"
                    >
                      Next
                      <ChevronRight aria-hidden="true" className="size-4" />
                    </Button>
                  </div>
                </nav>
              )}
            </>
          )}

        {view === "board" && boardQuery.isLoading && (
          <ApplicationLoadingState />
        )}
        {view === "board" && boardQuery.isError && (
          <ApplicationErrorState
            isRetrying={boardQuery.isFetching}
            onRetry={() => {
              void boardQuery.refetch();
            }}
          />
        )}
        {view === "board" &&
          boardQuery.isSuccess &&
          boardApplications.length === 0 && (
            <ApplicationEmptyState
              filtered={hasFilters}
              onClearFilters={clearFilters}
            />
          )}
        {view === "board" &&
          boardQuery.isSuccess &&
          boardStatusCounts &&
          boardApplications.length > 0 && (
            <ApplicationKanban
              applications={boardApplications}
              hasMore={Boolean(boardQuery.hasNextPage)}
              isLoadingMore={boardQuery.isFetchingNextPage}
              onLoadMore={() => {
                void boardQuery.fetchNextPage();
              }}
              statusCounts={boardStatusCounts}
            />
          )}
      </section>
    </PageContainer>
  );
}
