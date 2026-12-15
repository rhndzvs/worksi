import type { UseFormRegisterReturn } from "react-hook-form";
import { Input } from "@/components/ui/input";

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
      <label className="mb-1.5 block text-sm font-medium text-foreground" htmlFor={id}>
        {label}
      </label>
      <Input
        {...register}
        aria-describedby={error ? errorId : undefined}
        aria-invalid={Boolean(error)}
        autoComplete={autoComplete}
        id={id}
        type={type}
      />
      {error && (
        <p className="mt-1.5 text-xs text-error" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}
