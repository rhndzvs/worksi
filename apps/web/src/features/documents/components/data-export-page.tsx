"use client";

import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { useState } from "react";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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

type ExportAction = "all" | "selected" | null;

export function DataExportPage() {
  const { csrfToken } = useAuth();
  const [selected, setSelected] = useState<ExportDataset[]>(
    EXPORT_DATASETS.map(([dataset]) => dataset),
  );
  const [pendingAction, setPendingAction] = useState<ExportAction>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const catalog = useQuery<ExportCatalog>({
    queryKey: ["export-catalog"],
    queryFn: async () => (await apiRequest<ExportCatalog>("/exports")).data,
    retry: false,
  });
  const datasets = catalog.data?.datasets ?? [];
  const pending = pendingAction !== null;

  function toggle(dataset: ExportDataset) {
    setSelected((current) =>
      current.includes(dataset)
        ? current.filter((value) => value !== dataset)
        : [...current, dataset],
    );
    setError(null);
    setNotice(null);
  }

  async function exportSelection(values: ExportDataset[], action: ExportAction) {
    if (!csrfToken) {
      setError("Your session has expired. Please sign in again.");
      return;
    }
    if (values.length === 0) {
      setError("Select at least one data category to export.");
      return;
    }
    setPendingAction(action);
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
      setPendingAction(null);
    }
  }

  function exportAll() {
    const values = datasets.map(({ id }) => id);
    setSelected(values);
    void exportSelection(values, "all");
  }

  return (
    <PageContainer className="space-y-6 sm:space-y-8" width="narrow">
      <PageHeader
        description="Download a copy of the career information saved in your account. Documents themselves are not included in CSV exports."
        title="Data export"
      />

      {error && (
        <p
          className="rounded-lg border border-error/20 bg-error-background px-3 py-2 text-sm text-error"
          role="alert"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          className="rounded-lg border border-success/20 bg-success-background px-3 py-2 text-sm text-success"
          role="status"
        >
          {notice}
        </p>
      )}

      {catalog.isLoading && <LoadingState label="Loading export options..." />}
      {catalog.isError && (
        <ErrorState
          onRetry={() => {
            void catalog.refetch();
          }}
          retrying={catalog.isFetching}
          title="Unable to load export options."
        />
      )}

      {catalog.isSuccess && (
        <>
          <Card className="p-4 sm:p-6">
            <fieldset>
              <legend className="text-base font-semibold text-foreground">
                Choose data to export
              </legend>
              <p className="mt-1 text-sm text-secondary">
                One category downloads as CSV. Multiple categories download as one ZIP
                containing separate CSV files.
              </p>
              <div className="mt-4 grid gap-x-6 sm:grid-cols-2">
                {datasets.map(({ id, description }) => {
                  const label = EXPORT_DATASETS.find(([value]) => value === id)?.[1] ?? id;
                  return (
                    <label className="flex cursor-pointer gap-3 py-3" key={id}>
                      <input
                        checked={selected.includes(id)}
                        className="mt-1 size-4 shrink-0 accent-primary"
                        onChange={() => toggle(id)}
                        type="checkbox"
                      />
                      <span>
                        <span className="block text-sm font-medium text-foreground">
                          {label}
                        </span>
                        <span className="mt-1 block text-sm text-secondary">
                          {description}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </Card>
          <div className="flex flex-wrap justify-end gap-3">
            <Button
              disabled={pending || !csrfToken}
              loading={pendingAction === "all"}
              onClick={exportAll}
              type="button"
              variant="outline"
            >
              <Download aria-hidden="true" className="size-4" />
              {pendingAction === "all" ? "Preparing..." : "Export all data"}
            </Button>
            <Button
              disabled={pending || selected.length === 0 || !csrfToken}
              loading={pendingAction === "selected"}
              onClick={() => void exportSelection(selected, "selected")}
              type="button"
            >
              <Download aria-hidden="true" className="size-4" />
              {pendingAction === "selected" ? "Preparing export..." : "Export selected"}
            </Button>
          </div>
        </>
      )}
    </PageContainer>
  );
}
