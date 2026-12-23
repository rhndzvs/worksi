"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Search } from "lucide-react";
import { inputClasses } from "@/components/ui/input";
import { apiRequest } from "@/features/auth/lib/api";
import {
  statusLabel,
  type ApplicationPage,
} from "@/features/applications/types";
import type {
  CareerContact,
  CareerPage,
  CareerTask,
} from "@/features/career/types";
import { useDismissable } from "@/hooks/use-dismissable";
import { cn } from "@/lib/utils";

const SEARCH_DEBOUNCE_MS = 180;

interface GlobalSearchResults {
  applications: ApplicationPage["items"];
  tasks: CareerPage<CareerTask>["items"];
  contacts: CareerPage<CareerContact>["items"];
}

async function searchWorkspace(term: string): Promise<GlobalSearchResults> {
  const query = encodeURIComponent(term);
  const [applications, tasks, contacts] = await Promise.all([
    apiRequest<ApplicationPage>(
      `/applications?search=${query}&page_size=5&sort_by=updated_at&sort_order=desc`,
    ),
    apiRequest<CareerPage<CareerTask>>(
      `/tasks?search=${query}&page_size=5&sort_by=created_at&sort_order=desc`,
    ),
    apiRequest<CareerPage<CareerContact>>(
      `/contacts?search=${query}&page_size=5`,
    ),
  ]);
  return {
    applications: applications.data.items,
    tasks: tasks.data.items,
    contacts: contacts.data.items,
  };
}

const resultLinkClasses =
  "flex w-full flex-col gap-0.5 rounded-lg px-3 py-2 text-left transition-colors hover:bg-subtle focus-visible:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

function ResultGroup({
  label,
  count,
  children,
}: {
  label: string;
  count: number;
  children: ReactNode;
}) {
  return (
    <div className="py-1">
      <p className="px-3 py-1 text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
        {label}
        <span className="ml-1.5 font-medium normal-case tracking-normal">
          {count}
        </span>
      </p>
      <ul>{children}</ul>
    </div>
  );
}

export function GlobalSearch() {
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  const trimmed = query.trim();
  const showPanel = open && trimmed.length > 0;
  const settled = debounced === trimmed;

  const searchQuery = useQuery<GlobalSearchResults>({
    queryKey: ["global-search", debounced],
    queryFn: () => searchWorkspace(debounced),
    enabled: showPanel && debounced.length > 0,
    retry: false,
  });

  useDismissable(showPanel, () => setOpen(false), [containerRef], {
    restoreFocusRef: inputRef,
  });

  useEffect(() => {
    if (!trimmed) return;
    const timer = window.setTimeout(
      () => setDebounced(trimmed),
      SEARCH_DEBOUNCE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [trimmed]);

  useEffect(() => {
    function handleShortcut(event: globalThis.KeyboardEvent) {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    }
    document.addEventListener("keydown", handleShortcut);
    return () => document.removeEventListener("keydown", handleShortcut);
  }, []);

  const searching =
    showPanel &&
    (!settled || (debounced.length > 0 && searchQuery.isPending));
  const results = settled ? searchQuery.data : undefined;
  const totalResults = results
    ? results.applications.length +
      results.tasks.length +
      results.contacts.length
    : 0;

  function resultLinks(): HTMLAnchorElement[] {
    if (!panelRef.current) return [];
    return Array.from(
      panelRef.current.querySelectorAll<HTMLAnchorElement>("a[href]"),
    );
  }

  function closeAndClear() {
    setOpen(false);
    setQuery("");
    setDebounced("");
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      const first = resultLinks()[0];
      if (first) {
        event.preventDefault();
        first.focus();
      }
      return;
    }
    if (event.key === "Enter") {
      const first = resultLinks()[0];
      if (first && results && !searching) {
        event.preventDefault();
        first.click();
      }
    }
  }

  function handlePanelKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      return;
    }
    const links = resultLinks();
    if (links.length === 0) return;
    event.preventDefault();
    const currentIndex = links.findIndex(
      (link) => link === document.activeElement,
    );
    let nextIndex = 0;
    if (event.key === "End") {
      nextIndex = links.length - 1;
    } else if (event.key === "ArrowDown") {
      nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % links.length;
    } else if (event.key === "ArrowUp") {
      nextIndex = currentIndex <= 0 ? links.length - 1 : currentIndex - 1;
    }
    links[nextIndex]?.focus();
  }

  return (
    <div
      className="relative h-full min-w-0 max-w-md flex-1"
      ref={containerRef}
      role="search"
    >
      <div className="relative flex h-full items-center">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3 size-4 text-muted-foreground"
        />
        <input
          aria-keyshortcuts="Control+K Meta+K"
          aria-label="Search applications, tasks, contacts"
          className={cn(
            inputClasses,
            "border-strong-border bg-subtle/70 pl-9 pr-9 focus-visible:border-primary focus-visible:bg-white sm:pr-20",
          )}
          onChange={(event) => {
            const value = event.target.value;
            setQuery(value);
            setOpen(value.trim().length > 0);
            if (!value.trim()) setDebounced("");
          }}
          onFocus={() => {
            if (query.trim()) setOpen(true);
          }}
          maxLength={160}
          onKeyDown={handleInputKeyDown}
          placeholder="Search applications, tasks, contacts..."
          ref={inputRef}
          type="search"
          value={query}
        />
        <kbd
          aria-hidden="true"
          className="pointer-events-none absolute right-2 hidden items-center rounded border border-border bg-white px-1.5 py-0.5 text-[11px] font-medium leading-4 text-muted-foreground sm:inline-flex"
        >
          Ctrl K
        </kbd>
      </div>

      {showPanel && (
        <div
          aria-label="Search results"
          className="fixed left-4 right-4 top-[4.5rem] z-50 max-h-[min(28rem,calc(100vh-6rem))] overflow-y-auto rounded-xl border border-border bg-white p-1.5 sm:absolute sm:left-0 sm:right-auto sm:top-full sm:mt-2 sm:w-full sm:max-w-full"
          id={panelId}
          onKeyDown={handlePanelKeyDown}
          ref={panelRef}
          role="region"
        >
          {searching && (
            <div
              className="flex items-center gap-2 px-3 py-6 text-sm text-secondary"
              role="status"
            >
              <Loader2
                aria-hidden="true"
                className="size-4 animate-spin text-secondary"
              />
              Searching...
            </div>
          )}

          {!searching && settled && searchQuery.isError && (
            <div className="px-3 py-4 text-sm text-error" role="alert">
              <p>Unable to search right now.</p>
              <button
                className="mt-2 font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                onClick={() => {
                  void searchQuery.refetch();
                }}
                type="button"
              >
                Try again
              </button>
            </div>
          )}

          {!searching && settled && searchQuery.isSuccess && results && (
            <>
              <p className="sr-only" role="status">
                {totalResults}{" "}
                {totalResults === 1 ? "result" : "results"} found.
              </p>
              {totalResults === 0 ? (
                <p className="px-3 py-6 text-center text-sm text-secondary">
                  No results for “{trimmed}”.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {results.applications.length > 0 && (
                    <ResultGroup
                      count={results.applications.length}
                      label="Applications"
                    >
                      {results.applications.map((application) => (
                        <li key={application.id}>
                          <Link
                            className={resultLinkClasses}
                            href={`/app/applications/${application.id}`}
                            onClick={closeAndClear}
                          >
                            <span className="break-words text-sm font-medium text-foreground">
                              {application.job_title}
                            </span>
                            <span className="break-words text-xs text-secondary">
                              {application.company.name} ·{" "}
                              {statusLabel(application.status)}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ResultGroup>
                  )}

                  {results.tasks.length > 0 && (
                    <ResultGroup count={results.tasks.length} label="Tasks">
                      {results.tasks.map((task) => (
                        <li key={task.id}>
                          <Link
                            className={resultLinkClasses}
                            href="/app/tasks"
                            onClick={closeAndClear}
                          >
                            <span className="break-words text-sm font-medium text-foreground">
                              {task.title}
                            </span>
                            <span className="break-words text-xs text-secondary">
                              {task.application_id
                                ? "Application task"
                                : "General task"}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ResultGroup>
                  )}

                  {results.contacts.length > 0 && (
                    <ResultGroup count={results.contacts.length} label="Contacts">
                      {results.contacts.map((contact) => (
                        <li key={contact.id}>
                          <Link
                            className={resultLinkClasses}
                            href="/app/contacts"
                            onClick={closeAndClear}
                          >
                            <span className="break-words text-sm font-medium text-foreground">
                              {contact.full_name}
                            </span>
                            <span className="break-words text-xs text-secondary">
                              {[contact.role, contact.company_name]
                                .filter(Boolean)
                                .join(" · ") || contact.email || "Contact"}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ResultGroup>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
