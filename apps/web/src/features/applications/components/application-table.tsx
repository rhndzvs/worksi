import Link from "next/link";
import { Pencil } from "lucide-react";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { formatApplicationDate, type Application } from "../types";
import { StatusBadge } from "./status-badge";

function EditLink({ application }: { application: Application }) {
  return (
    <Link
      aria-label={`Edit ${application.job_title}`}
      className={cn(
        "inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-secondary transition-colors",
        "hover:bg-muted hover:text-foreground",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
      )}
      href={`/app/applications/${application.id}/edit`}
    >
      <Pencil aria-hidden="true" className="size-4" />
    </Link>
  );
}

function JobSummary({ application }: { application: Application }) {
  return (
    <>
      <Link
        className="block font-medium leading-5 text-foreground transition-colors [overflow-wrap:anywhere] hover:text-primary"
        href={`/app/applications/${application.id}`}
      >
        {application.job_title}
      </Link>
      <span className="mt-0.5 block leading-5 text-secondary [overflow-wrap:anywhere]">
        {application.company.name}
      </span>
    </>
  );
}

function LocationText({ application }: { application: Application }) {
  return (
    application.job_location ||
    application.company.location || (
      <span className="text-muted-foreground">—</span>
    )
  );
}

function AppliedDate({ application }: { application: Application }) {
  return application.date_applied ? (
    <time dateTime={application.date_applied}>
      {formatApplicationDate(application.date_applied)}
    </time>
  ) : (
    <span className="text-muted-foreground">Not applied</span>
  );
}

/** Stacked rows below 640px, where the five-column table would not fit. */
function ApplicationStackedList({
  applications,
}: {
  applications: Application[];
}) {
  return (
    <Card className="overflow-hidden sm:hidden">
      <ul aria-label="Application results" className="divide-y divide-border">
        {applications.map((application) => (
          <li className="p-4 text-sm" key={application.id}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <JobSummary application={application} />
              </div>
              <EditLink application={application} />
            </div>
            <div className="mt-2">
              <StatusBadge status={application.status} />
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-secondary">
              <div className="min-w-0">
                <dt className="text-xs">Location</dt>
                <dd className="[overflow-wrap:anywhere]">
                  <LocationText application={application} />
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs">Date applied</dt>
                <dd>
                  <AppliedDate application={application} />
                </dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function ApplicationTable({
  applications,
}: {
  applications: Application[];
}) {
  return (
    <>
      <ApplicationResultsTable applications={applications} />
      <ApplicationStackedList applications={applications} />
    </>
  );
}

function ApplicationResultsTable({
  applications,
}: {
  applications: Application[];
}) {
  return (
    <TableContainer
      aria-label="Application results"
      className="hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-subtle sm:block"
      role="region"
      tabIndex={0}
    >
      <Table className="min-w-[600px]">
        <TableHeader>
          <tr>
            <TableHead className="min-w-[180px]" scope="col">
              Job
            </TableHead>
            <TableHead className="whitespace-nowrap" scope="col">
              Status
            </TableHead>
            <TableHead className="min-w-[120px]" scope="col">
              Location
            </TableHead>
            <TableHead className="whitespace-nowrap" scope="col">
              Date applied
            </TableHead>
            <TableHead className="relative" scope="col">
              <span className="sr-only">Actions</span>
            </TableHead>
          </tr>
        </TableHeader>
        <TableBody>
          {applications.map((application) => (
            <TableRow key={application.id}>
              <TableCell className="min-w-[180px]">
                <JobSummary application={application} />
              </TableCell>
              <TableCell className="whitespace-nowrap">
                <StatusBadge status={application.status} />
              </TableCell>
              <TableCell className="min-w-[120px] text-secondary">
                <span className="block leading-5 [overflow-wrap:anywhere]">
                  <LocationText application={application} />
                </span>
              </TableCell>
              <TableCell className="whitespace-nowrap text-secondary">
                <AppliedDate application={application} />
              </TableCell>
              <TableCell className="whitespace-nowrap">
                <EditLink application={application} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
