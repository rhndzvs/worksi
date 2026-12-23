import type { ReactNode } from "react";

interface FilterFieldProps {
  children: ReactNode;
  htmlFor: string;
  label: string;
}

/** Compact label + control wrapper for list filters. Forms use `FormField`. */
export function FilterField({ children, htmlFor, label }: FilterFieldProps) {
  return (
    <div>
      <label
        className="mb-1.5 block text-xs font-medium text-secondary"
        htmlFor={htmlFor}
      >
        {label}
      </label>
      {children}
    </div>
  );
}
