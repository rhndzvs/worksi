"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ApiError, apiRequest } from "../lib/api";
import type { User } from "../types";
import { AuthField } from "./auth-field";
import { useAuth } from "./auth-provider";

const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter at least 2 characters.").max(100),
  email: z.email("Enter a valid email address."),
});

const passwordSchema = z
  .object({
    current_password: z.string().min(1, "Enter your current password."),
    new_password: z
      .string()
      .min(12, "Use at least 12 characters.")
      .max(128, "Use no more than 128 characters."),
    confirm_password: z.string(),
  })
  .refine((values) => values.new_password === values.confirm_password, {
    path: ["confirm_password"],
    message: "Passwords do not match.",
  });

type ProfileValues = z.input<typeof profileSchema>;
type PasswordValues = z.input<typeof passwordSchema>;

export function ProfileSettings({ user }: { user: User }) {
  const { csrfToken, updateUser, updateCsrfToken } = useAuth();
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    setError: setProfileFieldError,
    formState: { errors: profileErrors },
  } = useForm<ProfileValues>({
    defaultValues: { name: user.name, email: user.email },
  });
  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    setError: setPasswordFieldError,
    reset: resetPassword,
    formState: { errors: passwordErrors },
  } = useForm<PasswordValues>();

  const saveProfile = useMutation({
    mutationFn: async (values: ProfileValues) => {
      if (!csrfToken) {
        throw new ApiError("Your session has expired. Please sign in again.", 401);
      }
      return apiRequest<User>("/users/me", {
        method: "PATCH",
        body: { name: values.name.trim(), email: values.email.trim().toLowerCase() },
        csrfToken,
      });
    },
    onSuccess: ({ data }) => {
      updateUser(data);
      setProfileMessage("Your profile has been updated.");
      setProfileError(null);
    },
    onError: (error: Error) => {
      setProfileError(
        error instanceof ApiError
          ? error.message
          : "Unable to update your profile. Please try again.",
      );
      setProfileMessage(null);
    },
  });

  const changePassword = useMutation({
    mutationFn: async ({
      current_password,
      new_password,
    }: Omit<PasswordValues, "confirm_password">) => {
      if (!csrfToken) {
        throw new ApiError("Your session has expired. Please sign in again.", 401);
      }
      return apiRequest<{ message: string }>("/users/me/password", {
        method: "POST",
        body: { current_password, new_password },
        csrfToken,
      });
    },
    onSuccess: ({ data, csrfToken: nextCsrfToken }) => {
      if (nextCsrfToken) {
        updateCsrfToken(nextCsrfToken);
      }
      setPasswordMessage(data.message);
      setPasswordError(null);
      resetPassword();
    },
    onError: (error: Error) => {
      setPasswordError(
        error instanceof ApiError
          ? error.message
          : "Unable to change your password. Please try again.",
      );
      setPasswordMessage(null);
    },
  });

  function submitProfile(values: ProfileValues) {
    setProfileMessage(null);
    setProfileError(null);
    const parsed = profileSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === "name" || issue.path[0] === "email") {
          setProfileFieldError(issue.path[0], {
            type: "validate",
            message: issue.message,
          });
        }
      }
      return;
    }
    saveProfile.mutate(parsed.data);
  }

  function submitPassword(values: PasswordValues) {
    setPasswordMessage(null);
    setPasswordError(null);
    const parsed = passwordSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        if (
          issue.path[0] === "current_password" ||
          issue.path[0] === "new_password" ||
          issue.path[0] === "confirm_password"
        ) {
          setPasswordFieldError(issue.path[0], {
            type: "validate",
            message: issue.message,
          });
        }
      }
      return;
    }
    const { current_password, new_password } = parsed.data;
    changePassword.mutate({ current_password, new_password });
  }

  return (
    <div className="space-y-8">
      <section
        aria-labelledby="profile-heading"
        className="rounded-xl border border-border bg-white p-6 sm:p-8"
      >
        <h2 className="text-lg font-semibold" id="profile-heading">
          Profile
        </h2>
        <p className="mt-1 text-sm text-secondary">
          Update the name and email address associated with your account.
        </p>
        <form
          className="mt-6 max-w-lg space-y-4"
          noValidate
          onSubmit={handleProfileSubmit(submitProfile)}
        >
          <AuthField
            autoComplete="name"
            error={profileErrors.name?.message}
            id="profile-name"
            label="Name"
            register={registerProfile("name")}
          />
          <AuthField
            autoComplete="email"
            error={profileErrors.email?.message}
            id="profile-email"
            label="Email"
            register={registerProfile("email")}
            type="email"
          />
          {profileError && <StatusMessage message={profileError} kind="error" />}
          {profileMessage && (
            <StatusMessage message={profileMessage} kind="success" />
          )}
          <button
            className="min-h-11 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
            disabled={saveProfile.isPending || !csrfToken}
            type="submit"
          >
            {saveProfile.isPending ? "Saving..." : "Save profile"}
          </button>
        </form>
      </section>

      <section
        aria-labelledby="password-heading"
        className="rounded-xl border border-border bg-white p-6 sm:p-8"
      >
        <h2 className="text-lg font-semibold" id="password-heading">
          Change password
        </h2>
        <p className="mt-1 text-sm text-secondary">
          Other active sessions will be signed out after your password changes.
        </p>
        <form
          className="mt-6 max-w-lg space-y-4"
          noValidate
          onSubmit={handlePasswordSubmit(submitPassword)}
        >
          <AuthField
            autoComplete="current-password"
            error={passwordErrors.current_password?.message}
            id="current-password"
            label="Current password"
            register={registerPassword("current_password")}
            type="password"
          />
          <AuthField
            autoComplete="new-password"
            error={passwordErrors.new_password?.message}
            id="new-password"
            label="New password"
            register={registerPassword("new_password")}
            type="password"
          />
          <AuthField
            autoComplete="new-password"
            error={passwordErrors.confirm_password?.message}
            id="confirm-password"
            label="Confirm new password"
            register={registerPassword("confirm_password")}
            type="password"
          />
          {passwordError && (
            <StatusMessage message={passwordError} kind="error" />
          )}
          {passwordMessage && (
            <StatusMessage message={passwordMessage} kind="success" />
          )}
          <button
            className="min-h-11 rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-60"
            disabled={changePassword.isPending || !csrfToken}
            type="submit"
          >
            {changePassword.isPending ? "Updating..." : "Update password"}
          </button>
        </form>
      </section>
    </div>
  );
}

function StatusMessage({
  kind,
  message,
}: {
  kind: "error" | "success";
  message: string;
}) {
  return (
    <p
      aria-live="polite"
      className={`text-sm ${kind === "error" ? "text-error" : "text-success"}`}
      role={kind === "error" ? "alert" : "status"}
    >
      {message}
    </p>
  );
}
