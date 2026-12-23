import { Card } from "@/components/ui/card";
import type { DashboardResponse } from "../types";

/** A percentage of only a few applications would be misleading. */
const MINIMUM_FOR_PERCENTAGE = 5;

export function InterviewConversion({
  conversion: { reached_interview: reached, submitted },
}: {
  conversion: DashboardResponse["interview_conversion"];
}) {
  return (
    <section aria-labelledby="interview-conversion-heading" className="min-w-0">
      <h2
        className="mb-3 text-base font-semibold text-foreground"
        id="interview-conversion-heading"
      >
        Interview conversion
      </h2>
      <Card className="px-4 py-4 sm:px-5">
        <p className="text-sm text-secondary">
          {submitted === 0
            ? "No submitted applications yet."
            : `${reached} of ${submitted} ${
                submitted === 1 ? "application" : "applications"
              } reached an interview${
                submitted >= MINIMUM_FOR_PERCENTAGE
                  ? ` (${Math.round((reached / submitted) * 100)}%)`
                  : ""
              }`}
        </p>
      </Card>
    </section>
  );
}
