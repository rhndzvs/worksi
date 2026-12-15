import Link from "next/link";
import { Pencil } from "lucide-react";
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
    <div
      aria-label="Application results"
      className="overflow-x-auto rounded-md border border-border bg-white"
      role="region"
      tabIndex={0}
    >
      <table className="w-full min-w-[1050px] border-collapse text-left text-sm">
        <thead className="bg-subtle text-xs font-medium text-secondary">
          <tr>
            <th className="px-4 py-3" scope="col">
              Job title
            </th>
            <th className="px-4 py-3" scope="col">
              Company
            </th>
            <th className="px-4 py-3" scope="col">
              Location
            </th>
            <th className="px-4 py-3" scope="col">
              Employment
            </th>
            <th className="px-4 py-3" scope="col">
              Work arrangement
            </th>
            <th className="px-4 py-3" scope="col">
              Status
            </th>
            <th className="px-4 py-3" scope="col">
              Date applied
            </th>
            <th className="px-4 py-3" scope="col">
              Next action
            </th>
            <th className="px-4 py-3" scope="col">
              Last updated
            </th>
            <th className="px-4 py-3" scope="col">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {applications.map((application) => (
            <tr className="align-top hover:bg-subtle/60" key={application.id}>
              <td className="max-w-56 px-4 py-4">
                <Link
                  className="font-medium text-foreground hover:text-primary"
                  href={`/app/applications/${application.id}`}
                >
                  {application.job_title}
                </Link>
              </td>
              <td className="px-4 py-4">{application.company.name}</td>
              <td className="px-4 py-4 text-secondary">
                {application.job_location || application.company.location || "—"}
              </td>
              <td className="px-4 py-4 text-secondary">
                {employmentLabel(application.employment_type)}
              </td>
              <td className="px-4 py-4 text-secondary">
                {workArrangementLabel(application.work_arrangement)}
              </td>
              <td className="px-4 py-4">
                <StatusBadge status={application.status} />
              </td>
              <td className="whitespace-nowrap px-4 py-4 text-secondary">
                {application.date_applied
                  ? formatApplicationDate(application.date_applied)
                  : `Saved ${formatApplicationDate(application.date_saved)}`}
              </td>
              <td className="max-w-48 px-4 py-4 text-secondary">
                {application.next_action || "—"}
              </td>
              <td className="whitespace-nowrap px-4 py-4 text-secondary">
                {formatApplicationDate(application.updated_at)}
              </td>
              <td className="px-4 py-4">
                <Link
                  aria-label={`Edit ${application.job_title}`}
                  className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-md text-secondary hover:bg-muted hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                  href={`/app/applications/${application.id}/edit`}
                >
                  <Pencil aria-hidden="true" size={16} />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
