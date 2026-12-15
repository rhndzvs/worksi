"use client";

import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { apiRequest } from "../../auth/lib/api";
import {
  APPLICATION_QUERY_KEY,
  APPLICATION_STATUSES,
  EMPLOYMENT_TYPES,
  employmentLabel,
  statusLabel,
  type ApplicationPage,
  type ApplicationSortField,
} from "../types";
import { StatusBadge } from "./status-badge";

export function ApplicationsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [employmentType, setEmploymentType] = useState("");
  const [sortBy, setSortBy] = useState<ApplicationSortField>("created_at");
  const [page, setPage] = useState(1);

  const query = useQuery<ApplicationPage>({
    queryKey: [
      ...APPLICATION_QUERY_KEY,
      { search, status, employmentType, sortBy, page },
    ],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        page_size: "20",
        sort_by: sortBy,
        sort_order: "desc",
      });
      if (search.trim()) params.set("search", search.trim());
      if (status) params.set("status", status);
      if (employmentType) params.set("employment_type", employmentType);
      const response = await apiRequest<ApplicationPage>(
        `/applications?${params.toString()}`,
      );
      return response.data;
    },
    retry: false,
  });

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10 sm:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Applications</h1>
          <p className="mt-2 text-sm leading-6 text-secondary">
            Keep your opportunities and next steps in one place.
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
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
                setStatus(event.target.value);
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
                setEmploymentType(event.target.value);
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
        </div>
      </section>

      <section aria-label="Applications" className="mt-6">
        {query.isLoading && (
          <p className="py-12 text-center text-sm text-secondary" role="status">
            Loading applications...
          </p>
        )}
        {query.isError && (
          <p className="py-12 text-center text-sm text-error" role="alert">
            Unable to load applications. Please try again.
          </p>
        )}
        {query.isSuccess && query.data.items.length === 0 && (
          <div className="border-y border-border py-12 text-center">
            <h2 className="text-base font-semibold">
              {search || status || employmentType
                ? "No applications match these filters."
                : "No applications yet"}
            </h2>
            <p className="mt-2 text-sm text-secondary">
              {search || status || employmentType
                ? "Try changing or clearing your filters."
                : "Add an opportunity to start organizing your job search."}
            </p>
            {!search && !status && !employmentType && (
              <Link
                className="mt-4 inline-flex text-sm font-medium text-primary hover:text-primary-hover"
                href="/app/applications/new"
              >
                Add your first application
              </Link>
            )}
          </div>
        )}
        {query.isSuccess && query.data.items.length > 0 && (
          <ul className="divide-y divide-border border-y border-border">
            {query.data.items.map((application) => (
              <li key={application.id}>
                <Link
                  className="flex flex-col gap-3 py-5 transition-colors hover:bg-subtle/60 sm:flex-row sm:items-center sm:justify-between sm:px-3"
                  href={`/app/applications/${application.id}`}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-base font-semibold">
                      {application.job_title}
                    </span>
                    <span className="mt-1 block text-sm text-secondary">
                      {application.company.name}
                      {application.job_location
                        ? ` · ${application.job_location}`
                        : ""}
                    </span>
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="text-sm text-secondary">
                      {employmentLabel(application.employment_type)}
                    </span>
                    <StatusBadge status={application.status} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {query.isSuccess && query.data.total > query.data.page_size && (
          <nav
            aria-label="Application pages"
            className="mt-5 flex items-center justify-between"
          >
            <p className="text-sm text-secondary">
              Page {query.data.page} of{" "}
              {Math.ceil(query.data.total / query.data.page_size)}
            </p>
            <div className="flex gap-2">
              <button
                className="min-h-10 rounded-md border border-border px-3 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
                disabled={query.data.page <= 1}
                onClick={() => setPage((current) => current - 1)}
                type="button"
              >
                Previous
              </button>
              <button
                className="min-h-10 rounded-md border border-border px-3 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
                disabled={
                  query.data.page >=
                  Math.ceil(query.data.total / query.data.page_size)
                }
                onClick={() => setPage((current) => current + 1)}
                type="button"
              >
                Next
              </button>
            </div>
          </nav>
        )}
      </section>
    </main>
  );
}
