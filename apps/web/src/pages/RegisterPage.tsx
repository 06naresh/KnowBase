import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { AuthLayout } from "@/layouts/AuthLayout";
import { useAuth } from "@/features/auth/auth-provider";
import { FormField } from "@/features/auth/form-field";
import {
  registerSchema,
  type RegisterFormValues,
} from "@/features/auth/schemas";
import { getApiErrorMessage } from "@/services/api-client";

export function RegisterPage() {
  const { register: registerAccount } = useAuth();
  const [successEmail, setSuccessEmail] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      first_name: "",
      last_name: "",
      email: "",
      password: "",
      confirm_password: "",
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setSubmitError(null);
    try {
      const account = await registerAccount({
        first_name: values.first_name,
        last_name: values.last_name || undefined,
        email: values.email,
        password: values.password,
      });
      setSuccessEmail(account.email);
    } catch (error) {
      setSubmitError(getApiErrorMessage(error, "Unable to create the account."));
    }
  };

  if (successEmail) {
    return (
      <AuthLayout
        title="Account created"
        description={`We created your customer account for ${successEmail}.`}
      >
        <p className="text-sm text-muted-foreground">
          You can sign in now to submit and track support tickets.
        </p>
        <Button asChild className="mt-6 w-full">
          <Link to="/login">Go to sign in</Link>
        </Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Create your account"
      description="Public registration creates a customer account."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {submitError ? (
          <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            {submitError}
          </p>
        ) : null}
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            label="First name"
            htmlFor="register-first-name"
            error={errors.first_name?.message}
          >
            <Input
              id="register-first-name"
              autoComplete="given-name"
              aria-invalid={Boolean(errors.first_name)}
              aria-describedby={errors.first_name ? "register-first-name-error" : undefined}
              {...register("first_name")}
            />
          </FormField>
          <FormField
            label="Last name"
            htmlFor="register-last-name"
            error={errors.last_name?.message}
          >
            <Input
              id="register-last-name"
              autoComplete="family-name"
              aria-invalid={Boolean(errors.last_name)}
              aria-describedby={errors.last_name ? "register-last-name-error" : undefined}
              {...register("last_name")}
            />
          </FormField>
        </div>
        <FormField label="Email address" htmlFor="register-email" error={errors.email?.message}>
          <Input
            id="register-email"
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "register-email-error" : undefined}
            {...register("email")}
          />
        </FormField>
        <FormField
          label="Password"
          htmlFor="register-password"
          error={errors.password?.message}
          hint="Use at least 12 characters."
        >
          <PasswordInput
            id="register-password"
            autoComplete="new-password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "register-password-error" : undefined}
            {...register("password")}
          />
        </FormField>
        <FormField
          label="Confirm password"
          htmlFor="register-confirm-password"
          error={errors.confirm_password?.message}
        >
          <PasswordInput
            id="register-confirm-password"
            autoComplete="new-password"
            aria-invalid={Boolean(errors.confirm_password)}
            aria-describedby={
              errors.confirm_password ? "register-confirm-password-error" : undefined
            }
            {...register("confirm_password")}
          />
        </FormField>
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? "Creating account" : "Create account"}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link to="/login" className="text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
