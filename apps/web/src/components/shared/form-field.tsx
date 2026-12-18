import type { ReactNode } from "react";

interface FormFieldProps {
  children: ReactNode;
  className?: string;
  description?: ReactNode;
  error?: string;
  id: string;
  label: string;
}

/**
 * Shared label + control + helper/error wrapper used by all forms.
 */
export function FormField({
  children,
  className,
  description,
  error,
  id,
  label,
}: FormFieldProps) {
  return (
    <div className={className}>
      <label
        className="mb-1.5 block text-sm font-medium text-foreground"
        htmlFor={id}
      >
        {label}
      </label>
      {children}
      {description && (
        <p
          className="mt-1.5 text-xs leading-5 text-secondary"
          id={`${id}-description`}
        >
          {description}
        </p>
      )}
      {error && (
        <p
          className="mt-1.5 text-xs font-medium text-error"
          id={`${id}-error`}
          role="alert"
        >
          {error}
        </p>
      )}
    </div>
  );
}
