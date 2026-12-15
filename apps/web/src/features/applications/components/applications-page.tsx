"use client";

import Link from "next/link";
import { Columns3, List, Plus, Search } from "lucide-react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useState } from "react";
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

function ApplicationEmptyState({ filtered }: { filtered: boolean }) {
  return (
    <div className="border-y border-border py-12 text-center">
      <h2 className="text-base font-semibold">
        {filtered ? "No applications match these filters." : "No applications yet"}
      </h2>
      <p className="mt-2 text-sm text-secondary">
        {filtered
          ? "Try changing or clearing your filters."
          : "Add an opportunity to start organizing your job search."}
      </p>
      {!filtered && (
        <Link
          className="mt-4 inline-flex text-sm font-medium text-primary hover:text-primary-hover"
          href="/app/applications/new"
        >
          Add your first application
        </Link>
      )}
    </div>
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
    queryKey: [
      ...APPLICATION_QUERY_KEY,
      "table",
      filters,
      page,
    ],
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
  const pageCount = tableQuery.data
    ? Math.ceil(tableQuery.data.total / tableQuery.data.page_size)
    : 0;

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-10 sm:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Applications</h1>
          <p className="mt-2 text-sm leading-6 text-secondary">
            Review your opportunities in a list or by application status.
          </p>
        </div>
        <Link
          className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
          href="/app/applications/new"
        >
          <Plus aria-hidden="true" size={16} />
          Add application
        </Link>
      </div>

      <section aria-label="Application filters" className="mt-8">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <label className="relative sm:col-span-2 lg:col-span-1">
            <span className="sr-only">Search applications</span>
            <Search
              aria-hidden="true"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              size={16}
            />
            <input
              className="min-h-11 w-full rounded-md border border-border bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              onChange={(event) => {
                setPage(1);
                setSearch(event.target.value);
              }}
              placeholder="Search title or company"
              type="search"
              value={search}
            />
          </label>
          <label>
            <span className="sr-only">Filter by status</span>
            <select
              className="min-h-11 w-full rounded-md border border-border bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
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
            </select>
          </label>
          <label>
            <span className="sr-only">Filter by employment type</span>
            <select
              className="min-h-11 w-full rounded-md border border-border bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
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
            </select>
          </label>
          <label>
            <span className="sr-only">Filter by work arrangement</span>
            <select
              className="min-h-11 w-full rounded-md border border-border bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              onChange={(event) => {
                setPage(1);
                setWorkArrangement(
                  event.target.value as WorkArrangement | "",
                );
              }}
              value={workArrangement}
            >
              <option value="">All work arrangements</option>
              {WORK_ARRANGEMENTS.map((item) => (
                <option key={item} value={item}>
                  {workArrangementLabel(item)}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Sort applications</span>
            <select
              className="min-h-11 w-full rounded-md border border-border bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              onChange={(event) => {
                setPage(1);
                setSortBy(event.target.value as ApplicationSortField);
              }}
              value={sortBy}
            >
              <option value="created_at">Date created</option>
              <option value="updated_at">Recently updated</option>
              <option value="date_applied">Application date</option>
            </select>
          </label>
          <button
            aria-label={`Sort ${sortOrder === "desc" ? "ascending" : "descending"}`}
            className="min-h-11 rounded-md border border-border bg-white px-3 py-2 text-sm text-secondary hover:bg-subtle"
            onClick={() => {
              setPage(1);
              setSortOrder((current) => (current === "desc" ? "asc" : "desc"));
            }}
            type="button"
          >
            {sortOrder === "desc" ? "Newest first" : "Oldest first"}
          </button>
        </div>
      </section>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-secondary">
          Search and filters apply to both views.
        </p>
        <div aria-label="Application view" className="inline-flex rounded-md border border-border bg-white p-1" role="group">
          <button
            aria-pressed={view === "table"}
            className={`inline-flex min-h-9 items-center gap-2 rounded px-3 text-sm font-medium ${view === "table" ? "bg-primary-light text-primary" : "text-secondary hover:bg-subtle"}`}
            onClick={() => setView("table")}
            type="button"
          >
            <List aria-hidden="true" size={16} />
            List
          </button>
          <button
            aria-pressed={view === "board"}
            className={`inline-flex min-h-9 items-center gap-2 rounded px-3 text-sm font-medium ${view === "board" ? "bg-primary-light text-primary" : "text-secondary hover:bg-subtle"}`}
            onClick={() => setView("board")}
            type="button"
          >
            <Columns3 aria-hidden="true" size={16} />
            Kanban
          </button>
        </div>
      </div>

      <section aria-label="Applications" className="mt-6">
        {view === "table" && tableQuery.isLoading && (
          <p className="py-12 text-center text-sm text-secondary" role="status">
            Loading applications...
          </p>
        )}
        {view === "table" && tableQuery.isError && (
          <p className="py-12 text-center text-sm text-error" role="alert">
            Unable to load applications. Please try again.
          </p>
        )}
        {view === "table" &&
          tableQuery.isSuccess &&
          tableQuery.data.items.length === 0 && (
            <ApplicationEmptyState filtered={hasFilters} />
          )}
        {view === "table" &&
          tableQuery.isSuccess &&
          tableQuery.data.items.length > 0 && (
            <>
              <ApplicationTable applications={tableQuery.data.items} />
              {tableQuery.data.total > tableQuery.data.page_size && (
                <nav
                  aria-label="Application pages"
                  className="mt-5 flex items-center justify-between"
                >
                  <p className="text-sm text-secondary">
                    Page {tableQuery.data.page} of {pageCount}
                  </p>
                  <div className="flex gap-2">
                    <button
                      className="min-h-10 rounded-md border border-border px-3 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={tableQuery.data.page <= 1}
                      onClick={() => setPage((current) => current - 1)}
                      type="button"
                    >
                      Previous
                    </button>
                    <button
                      className="min-h-10 rounded-md border border-border px-3 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={tableQuery.data.page >= pageCount}
                      onClick={() => setPage((current) => current + 1)}
                      type="button"
                    >
                      Next
                    </button>
                  </div>
                </nav>
              )}
            </>
          )}
        {view === "board" && boardQuery.isLoading && (
          <p className="py-12 text-center text-sm text-secondary" role="status">
            Loading applications...
          </p>
        )}
        {view === "board" && boardQuery.isError && (
          <p className="py-12 text-center text-sm text-error" role="alert">
            Unable to load applications. Please try again.
          </p>
        )}
        {view === "board" &&
          boardQuery.isSuccess &&
          boardApplications.length === 0 && (
            <ApplicationEmptyState filtered={hasFilters} />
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
    </main>
  );
}
