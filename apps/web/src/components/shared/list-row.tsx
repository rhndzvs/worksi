import { Fragment, type ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** Bordered list that holds `ListRow` items. */
export function ListRows({ children }: { children: ReactNode }) {
  return (
    <Card className="overflow-hidden">
      <ul className="divide-y divide-border">{children}</ul>
    </Card>
  );
}

interface ListRowProps {
  title: string;
  titleClassName?: string;
  className?: string;
  /** Status badges shown beside the title. */
  badges?: ReactNode;
  /** Short facts joined with a dot; empty values are skipped. */
  details: ReactNode[];
  /** One supporting line below the details. */
  supporting?: ReactNode;
  /** The single main action. */
  action: ReactNode;
  /** The `ActionMenu` with secondary actions. */
  menu: ReactNode;
  /** Expanded content below the row. */
  children?: ReactNode;
}

/** Shared row layout for the Tasks, Contacts, and Documents lists. */
export function ListRow({
  title,
  titleClassName,
  className,
  badges,
  details,
  supporting,
  action,
  menu,
  children,
}: ListRowProps) {
  return (
    <li className={cn("px-4 py-4 sm:px-5", className)}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div className="min-w-0 sm:flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h2
              className={cn(
                "min-w-0 text-sm font-semibold [overflow-wrap:anywhere]",
                titleClassName ?? "text-foreground",
              )}
            >
              {title}
            </h2>
            {badges}
          </div>
          <p className="mt-1 text-sm text-secondary [overflow-wrap:anywhere]">
            {details.filter(Boolean).map((detail, index) => (
              <Fragment key={index}>
                {index > 0 && " · "}
                {detail}
              </Fragment>
            ))}
          </p>
          {supporting && <div className="mt-1 text-sm">{supporting}</div>}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {action}
          {menu}
        </div>
      </div>
      {children}
    </li>
  );
}
