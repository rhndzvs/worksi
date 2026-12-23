import { Card } from "@/components/ui/card";
import type { DashboardResponse } from "../types";

const MONTH_FORMAT = new Intl.DateTimeFormat("en", { month: "short" });

export function WeeklyApplicationsChart({
  weeks,
}: {
  weeks: DashboardResponse["weekly_applications"];
}) {
  const largest = Math.max(...weeks.map((week) => week.count), 0);

  return (
    <section aria-labelledby="weekly-applications-heading" className="min-w-0">
      <h2
        className="mb-3 text-base font-semibold text-foreground"
        id="weekly-applications-heading"
      >
        Applications over time
      </h2>

      <Card className="px-4 py-4 sm:px-5">
        {largest === 0 ? (
          <p className="text-sm text-secondary">
            No applications with an applied date in the last 8 weeks.
          </p>
        ) : (
          <>
            <p className="text-xs leading-5 text-secondary">
              Applications per week by date applied. Weeks start on Monday.
            </p>
            <ol className="mt-4 grid grid-cols-8">
              {weeks.map((week, index) => {
                const start = new Date(`${week.week_start}T00:00:00`);
                const month = MONTH_FORMAT.format(start);
                const current = index === weeks.length - 1;
                return (
                  <li className="min-w-0 text-center" key={week.week_start}>
                    <span className="sr-only">
                      {`${current ? "This week, starting" : "Week of"} ${month} ${start.getDate()}: ${week.count} ${
                        week.count === 1 ? "application" : "applications"
                      }`}
                    </span>
                    <span aria-hidden="true">
                      <span className="flex h-36 flex-col items-center justify-end border-b border-strong-border">
                        <span className="text-sm font-medium leading-5 text-foreground">
                          {week.count}
                        </span>
                        {week.count > 0 && (
                          <span
                            className="mt-1 w-5 shrink-0 rounded-t bg-primary sm:w-6"
                            style={{
                              // Leaves room above the tallest bar for its value.
                              height: `${(week.count / largest) * 80}%`,
                            }}
                          />
                        )}
                      </span>
                      <span className="mt-2 block text-xs leading-4 text-secondary">
                        <span className="block sm:inline">
                          {current ? "This" : month}
                        </span>{" "}
                        <span className="block sm:inline">
                          {current ? "week" : start.getDate()}
                        </span>
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </Card>
    </section>
  );
}
