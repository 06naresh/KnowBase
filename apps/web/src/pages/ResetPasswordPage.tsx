import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useSearchParams } from "react-router-dom";

import { ErrorState } from "@/components/feedback/error-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AuthLayout } from "@/layouts/AuthLayout";
import { authApi } from "@/features/auth/api";
import { FormField } from "@/features/auth/form-field";
import {
  resetPasswordSchema,
  type ResetPasswordFormValues,
} from "@/features/auth/schemas";
import { getApiErrorMessage } from "@/services/api-client";

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirm_password: "" },
  });

  const onSubmit = async (values: ResetPasswordFormValues) => {
    setSubmitError(null);
    try {
      await authApi.resetPassword({ token, password: values.password });
      setSubmitted(true);
    } catch (error) {
      setSubmitError(getApiErrorMessage(error, "Unable to reset the password."));
    }
  };

  if (submitted) {
    return (
      <AuthLayout
        title="Password reset"
        description="Your password has been updated."
      >
        <Button asChild className="w-full">
          <Link to="/login">Sign in with your new password</Link>
        </Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Reset your password"
      description="Choose a new password for your KnowBase account."
    >
      {!token ? (
        <ErrorState message="This reset link is missing its token. Please request a new link." />
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          {submitError ? (
            <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {submitError}
            </p>
          ) : null}
          <FormField
            label="New password"
            htmlFor="reset-password"
            error={errors.password?.message}
            hint="Use at least 12 characters."
          >
            <Input
              id="reset-password"
              type="password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "reset-password-error" : undefined}
              {...register("password")}
            />
          </FormField>
          <FormField
            label="Confirm new password"
            htmlFor="reset-confirm-password"
            error={errors.confirm_password?.message}
          >
            <Input
              id="reset-confirm-password"
              type="password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.confirm_password)}
              aria-describedby={
                errors.confirm_password ? "reset-confirm-password-error" : undefined
              }
              {...register("confirm_password")}
            />
          </FormField>
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Resetting password" : "Reset password"}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
