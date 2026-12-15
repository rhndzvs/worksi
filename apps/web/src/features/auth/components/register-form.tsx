"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ApiError, apiRequest } from "../lib/api";
import type { User } from "../types";
import { AuthField } from "./auth-field";
import { useAuth } from "./auth-provider";

const registrationSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your name.").max(100),
    email: z.email("Enter a valid email address."),
    password: z
      .string()
      .min(12, "Use at least 12 characters.")
      .max(128, "Use no more than 128 characters."),
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

type RegistrationValues = z.input<typeof registrationSchema>;
type RegistrationPayload = Omit<RegistrationValues, "confirmPassword">;

interface RegisterFormProps {
  redirectTo: string;
}

export function RegisterForm({ redirectTo }: RegisterFormProps) {
  const router = useRouter();
  const { setAuthenticatedSession } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegistrationValues>();

  const registration = useMutation({
    mutationFn: (payload: RegistrationPayload) =>
      apiRequest<User>("/auth/register", {
        method: "POST",
        body: payload,
      }),
    onSuccess: async (result) => {
      if (!result.csrfToken) {
        setServerError("The server did not provide a secure session token.");
        return;
      }
      await setAuthenticatedSession(result.data, result.csrfToken);
      router.replace(redirectTo);
      router.refresh();
    },
    onError: (error: Error) => {
      setServerError(
        error instanceof ApiError
          ? error.message
          : "Unable to create your account. Please try again.",
      );
    },
  });

  function submit(values: RegistrationValues) {
    setServerError(null);
    const parsed = registrationSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (
          field === "name" ||
          field === "email" ||
          field === "password" ||
          field === "confirmPassword"
        ) {
          setError(field, { type: "validate", message: issue.message });
        }
      }
      return;
    }
    const { name, email, password } = parsed.data;
    registration.mutate({ name, email: email.trim().toLowerCase(), password });
  }

  return (
    <form className="space-y-4" noValidate onSubmit={handleSubmit(submit)}>
      <AuthField
        autoComplete="name"
        error={errors.name?.message}
        id="name"
        label="Name"
        register={register("name")}
      />
      <AuthField
        autoComplete="email"
        error={errors.email?.message}
        id="email"
        label="Email"
        register={register("email")}
        type="email"
      />
      <AuthField
        autoComplete="new-password"
        error={errors.password?.message}
        id="password"
        label="Password"
        register={register("password")}
        type="password"
      />
      <AuthField
        autoComplete="new-password"
        error={errors.confirmPassword?.message}
        id="confirmPassword"
        label="Confirm password"
        register={register("confirmPassword")}
        type="password"
      />
      {serverError && (
        <p aria-live="polite" className="text-sm text-error" role="alert">
          {serverError}
        </p>
      )}
      <button
        className="inline-flex min-h-11 w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
        disabled={registration.isPending}
        type="submit"
      >
        {registration.isPending ? "Creating account..." : "Create account"}
      </button>
    </form>
  );
}

export function RegisterFooter() {
  return (
    <>
      Already have an account?{" "}
      <Link
        className="font-medium text-primary hover:text-primary-hover"
        href="/login"
      >
        Sign in
      </Link>
    </>
  );
}
