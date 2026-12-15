"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useAuth } from "../../auth/components/auth-provider";
import { ApiError, apiDownload, apiRequest, saveDownload } from "../../auth/lib/api";
import {
  EXPORT_DATASETS,
  type ExportCatalog,
  type ExportDataset,
} from "../types";

function message(error: unknown): string {
  return error instanceof ApiError ? error.message : "Unable to prepare this export.";
}

export function DataExportPage() {
  const { csrfToken } = useAuth();
  const [selected, setSelected] = useState<ExportDataset[]>(
    EXPORT_DATASETS.map(([dataset]) => dataset),
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const catalog = useQuery<ExportCatalog>({
    queryKey: ["export-catalog"],
    queryFn: async () => (await apiRequest<ExportCatalog>("/exports")).data,
    retry: false,
  });
  const datasets = catalog.data?.datasets ?? [];

  function toggle(dataset: ExportDataset) {
    setSelected((current) =>
      current.includes(dataset)
        ? current.filter((value) => value !== dataset)
        : [...current, dataset],
    );
    setError(null);
    setNotice(null);
  }

  async function exportSelection(values: ExportDataset[]) {
    if (!csrfToken) {
      setError("Your session has expired. Please sign in again.");
      return;
    }
    if (values.length === 0) {
      setError("Select at least one data category to export.");
      return;
    }
    setPending(true);
    setError(null);
    setNotice(null);
    try {
      const blob = await apiDownload("/exports", {
        method: "POST",
        body: { datasets: values },
        csrfToken,
      });
      const filename = values.length === 1
        ? `worksi-${values[0]}.csv`
        : "worksi-export.zip";
      saveDownload(blob, filename);
      setNotice(values.length === 1 ? "CSV export downloaded." : "ZIP export downloaded.");
    } catch (reason) {
      setError(message(reason));
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-10 sm:px-8">
      <h1 className="text-2xl font-semibold tracking-tight">Data export</h1>
      <p className="mt-2 text-sm text-secondary">
        Download a copy of the career information saved in your account.
        Documents themselves are not included in CSV exports.
      </p>

      {error && <p className="mt-5 text-sm text-error" role="alert">{error}</p>}
      {notice && <p className="mt-5 text-sm text-success" role="status">{notice}</p>}
      {catalog.isLoading && <p className="mt-6 text-sm text-secondary" role="status">Loading export options...</p>}
      {catalog.isError && <p className="mt-6 text-sm text-error" role="alert">Unable to load export options.</p>}

      {catalog.isSuccess && (
        <>
          <fieldset className="mt-6 rounded-lg border border-border bg-white p-5">
            <legend className="px-1 text-sm font-semibold">Choose data to export</legend>
            <p className="mb-4 text-sm text-secondary">
              One category downloads as CSV. Multiple categories download as one ZIP containing separate CSV files.
            </p>
            <div className="divide-y divide-border">
              {datasets.map(({ id, description }) => {
                const label = EXPORT_DATASETS.find(([value]) => value === id)?.[1] ?? id;
                return (
                  <label className="flex cursor-pointer gap-3 py-3" key={id}>
                    <input
                      checked={selected.includes(id)}
                      className="mt-1 accent-primary"
                      onChange={() => toggle(id)}
                      type="checkbox"
                    />
                    <span>
                      <span className="block text-sm font-medium">{label}</span>
                      <span className="mt-1 block text-sm text-secondary">{description}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
          <div className="mt-5 flex flex-wrap justify-end gap-3">
            <button
              className="min-h-10 rounded-md border border-border px-4 text-sm font-medium hover:bg-subtle"
              disabled={pending || !csrfToken}
              onClick={() => {
                setSelected(datasets.map(({ id }) => id));
                void exportSelection(datasets.map(({ id }) => id));
              }}
              type="button"
            >
              {pending && selected.length === datasets.length ? "Preparing..." : "Export all data"}
            </button>
            <button
              className="min-h-10 rounded-md bg-primary px-4 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-60"
              disabled={pending || selected.length === 0 || !csrfToken}
              onClick={() => void exportSelection(selected)}
              type="button"
            >
              {pending ? "Preparing export..." : "Export selected"}
            </button>
          </div>
        </>
      )}
    </main>
  );
}
