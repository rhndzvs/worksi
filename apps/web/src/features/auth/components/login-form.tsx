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

const loginSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

type LoginValues = z.input<typeof loginSchema>;

interface LoginFormProps {
  redirectTo: string;
}

export function LoginForm({ redirectTo }: LoginFormProps) {
  const router = useRouter();
  const { setAuthenticatedSession } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginValues>();

  const login = useMutation({
    mutationFn: (credentials: LoginValues) =>
      apiRequest<User>("/auth/login", {
        method: "POST",
        body: {
          ...credentials,
          email: credentials.email.trim().toLowerCase(),
        },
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
          : "Unable to sign in. Please try again.",
      );
    },
  });

  function submit(values: LoginValues) {
    setServerError(null);
    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === "email" || issue.path[0] === "password") {
          setError(issue.path[0], {
            type: "validate",
            message: issue.message,
          });
        }
      }
      return;
    }
    login.mutate(parsed.data);
  }

  return (
    <form className="space-y-4" noValidate onSubmit={handleSubmit(submit)}>
      <AuthField
        autoComplete="email"
        error={errors.email?.message}
        id="email"
        label="Email"
        register={register("email")}
        type="email"
      />
      <AuthField
        autoComplete="current-password"
        error={errors.password?.message}
        id="password"
        label="Password"
        register={register("password")}
        type="password"
      />
      {serverError && (
        <p aria-live="polite" className="text-sm text-error" role="alert">
          {serverError}
        </p>
      )}
      <button
        className="inline-flex min-h-11 w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
        disabled={login.isPending}
        type="submit"
      >
        {login.isPending ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}

export function LoginFooter() {
  return (
    <>
      New to Worksi?{" "}
      <Link
        className="font-medium text-primary hover:text-primary-hover"
        href="/register"
      >
        Create an account
      </Link>
    </>
  );
}
