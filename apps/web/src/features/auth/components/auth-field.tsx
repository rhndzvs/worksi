import type { UseFormRegisterReturn } from "react-hook-form";

interface AuthFieldProps {
  autoComplete: string;
  error?: string;
  id: string;
  label: string;
  register: UseFormRegisterReturn;
  type?: "email" | "password" | "text";
}

export function AuthField({
  autoComplete,
  error,
  id,
  label,
  register,
  type = "text",
}: AuthFieldProps) {
  const errorId = `${id}-error`;
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium" htmlFor={id}>
        {label}
      </label>
      <input
        {...register}
        aria-describedby={error ? errorId : undefined}
        aria-invalid={Boolean(error)}
        autoComplete={autoComplete}
        className="min-h-11 w-full rounded-md border border-border bg-white px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
        id={id}
        type={type}
      />
      {error && (
        <p className="mt-1 text-xs text-error" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}
