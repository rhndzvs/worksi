import Link from "next/link";
import { Pencil } from "lucide-react";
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

export function ApplicationTable({
  applications,
}: {
  applications: Application[];
}) {
  return (
    <TableContainer
      aria-label="Application results"
      className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-subtle"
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
                <Link
                  className="block break-words font-medium leading-5 text-foreground transition-colors hover:text-primary"
                  href={`/app/applications/${application.id}`}
                >
                  {application.job_title}
                </Link>
                <span className="mt-0.5 block break-words leading-5 text-secondary">
                  {application.company.name}
                </span>
              </TableCell>
              <TableCell className="whitespace-nowrap">
                <StatusBadge status={application.status} />
              </TableCell>
              <TableCell className="min-w-[120px] text-secondary">
                <span className="block break-words leading-5">
                  {application.job_location || application.company.location || (
                    <span className="text-muted-foreground">—</span>
                  )}
                </span>
              </TableCell>
              <TableCell className="whitespace-nowrap text-secondary">
                {application.date_applied ? (
                  <time dateTime={application.date_applied}>
                    {formatApplicationDate(application.date_applied)}
                  </time>
                ) : (
                  <span className="text-muted-foreground">Not applied</span>
                )}
              </TableCell>
              <TableCell className="whitespace-nowrap">
                <Link
                  aria-label={`Edit ${application.job_title}`}
                  className={cn(
                    "inline-flex size-9 items-center justify-center rounded-lg text-secondary transition-colors",
                    "hover:bg-muted hover:text-foreground",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                  )}
                  href={`/app/applications/${application.id}/edit`}
                >
                  <Pencil aria-hidden="true" className="size-4" />
                </Link>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
