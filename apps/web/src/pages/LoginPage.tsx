import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { ErrorState } from "@/components/feedback/error-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { AuthLayout } from "@/layouts/AuthLayout";
import { useAuth } from "@/features/auth/auth-provider";
import { FormField } from "@/features/auth/form-field";
import {
  loginSchema,
  type LoginFormValues,
} from "@/features/auth/schemas";
import { getApiErrorMessage } from "@/services/api-client";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: LoginFormValues) => {
    try {
      const currentUser = await login(values);
      const next = searchParams.get("next");
      const safeNext = next?.startsWith("/") && !next.startsWith("//") ? next : null;
      const defaultDestination =
        currentUser.role === "CUSTOMER"
          ? "/customer/dashboard"
          : currentUser.role === "AGENT"
            ? "/agent/dashboard"
            : currentUser.role === "ADMIN"
              ? "/admin/dashboard"
              : "/";
      navigate(safeNext ?? defaultDestination);
    } catch (error) {
      setError("root", {
        message: getApiErrorMessage(error, "Unable to sign in."),
      });
    }
  };

  return (
    <AuthLayout title="Welcome back" description="Sign in to manage your support requests.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {errors.root?.message ? (
          <ErrorState message={errors.root.message} />
        ) : null}
        <FormField
          label="Email address"
          htmlFor="login-email"
          error={errors.email?.message}
        >
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "login-email-error" : undefined}
            {...register("email")}
          />
        </FormField>
        <FormField
          label="Password"
          htmlFor="login-password"
          error={errors.password?.message}
        >
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "login-password-error" : undefined}
            {...register("password")}
          />
        </FormField>
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? "Signing in" : "Sign in"}
        </Button>
      </form>
      <div className="mt-6 flex flex-col gap-2 text-sm text-muted-foreground sm:flex-row sm:justify-between">
        <Link to="/forgot-password" className="text-primary hover:underline">
          Forgot your password?
        </Link>
        <Link to="/register" className="text-primary hover:underline">
          Create an account
        </Link>
      </div>
    </AuthLayout>
  );
}
