import Link from "next/link";
import { BriefcaseBusiness } from "lucide-react";
import { cn } from "@/lib/utils";

interface BrandProps {
  href?: string;
  className?: string;
  showWordmark?: boolean;
  linkClassName?: string;
  onClick?: () => void;
}

export function Brand({
  href = "/",
  className,
  showWordmark = true,
  linkClassName,
  onClick,
}: BrandProps) {
  return (
    <Link
      aria-label="Worksi"
      className={cn(
        "inline-flex w-fit items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
        linkClassName,
      )}
      href={href}
      onClick={onClick}
    >
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground",
          className,
        )}
      >
        <BriefcaseBusiness aria-hidden="true" className="size-4" strokeWidth={2} />
      </span>
      {showWordmark && (
        <span className="text-base font-semibold tracking-tight text-foreground">
          worksi
        </span>
      )}
    </Link>
  );
}
