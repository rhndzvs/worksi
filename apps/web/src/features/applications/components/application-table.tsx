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
import {
  employmentLabel,
  formatApplicationDate,
  workArrangementLabel,
  type Application,
} from "../types";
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
      <Table className="min-w-[520px] sm:min-w-[640px] xl:min-w-[860px] min-[1440px]:min-w-[1024px]">
        <TableHeader>
          <tr>
            <TableHead className="min-w-[170px]" scope="col">
              Job title
            </TableHead>
            <TableHead className="min-w-[110px]" scope="col">
              Company
            </TableHead>
            <TableHead className="whitespace-nowrap" scope="col">
              Status
            </TableHead>
            <TableHead className="whitespace-nowrap" scope="col">
              Applied
            </TableHead>
            <TableHead
              className="hidden whitespace-nowrap sm:table-cell"
              scope="col"
            >
              Saved
            </TableHead>
            <TableHead
              className="hidden min-w-[96px] xl:table-cell"
              scope="col"
            >
              Location
            </TableHead>
            <TableHead
              className="hidden whitespace-nowrap xl:table-cell"
              scope="col"
            >
              Employment
            </TableHead>
            <TableHead
              className="hidden min-w-[120px] min-[1440px]:table-cell"
              scope="col"
            >
              Next action
            </TableHead>
            <TableHead
              className="hidden whitespace-nowrap min-[1440px]:table-cell"
              scope="col"
            >
              Last updated
            </TableHead>
            <TableHead className="relative" scope="col">
              <span className="sr-only">Actions</span>
            </TableHead>
          </tr>
        </TableHeader>
        <TableBody>
          {applications.map((application) => (
            <TableRow key={application.id}>
              <TableCell className="min-w-[170px]">
                <Link
                  className="block break-words font-medium leading-5 text-foreground transition-colors hover:text-primary"
                  href={`/app/applications/${application.id}`}
                >
                  {application.job_title}
                </Link>
              </TableCell>
              <TableCell className="min-w-[110px]">
                <span className="block break-words leading-5 text-secondary">
                  {application.company.name}
                </span>
              </TableCell>
              <TableCell className="whitespace-nowrap">
                <StatusBadge status={application.status} />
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
              <TableCell className="hidden whitespace-nowrap text-secondary sm:table-cell">
                <time dateTime={application.date_saved}>
                  {formatApplicationDate(application.date_saved)}
                </time>
              </TableCell>
              <TableCell className="hidden min-w-[96px] text-secondary xl:table-cell">
                <span className="block break-words leading-5">
                  {application.job_location || application.company.location ? (
                    application.job_location || application.company.location
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </span>
              </TableCell>
              <TableCell className="hidden whitespace-nowrap xl:table-cell">
                <span className="block text-foreground">
                  {employmentLabel(application.employment_type)}
                </span>
                <span className="block text-xs leading-5 text-secondary">
                  {workArrangementLabel(application.work_arrangement)}
                </span>
              </TableCell>
              <TableCell className="hidden min-w-[120px] min-[1440px]:table-cell">
                {application.next_action ? (
                  <span className="block break-words leading-5 text-secondary">
                    {application.next_action}
                  </span>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </TableCell>
              <TableCell className="hidden whitespace-nowrap text-secondary min-[1440px]:table-cell">
                <time dateTime={application.updated_at}>
                  {formatApplicationDate(application.updated_at)}
                </time>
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
