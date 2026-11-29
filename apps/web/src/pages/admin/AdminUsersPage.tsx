import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { useSearchParams } from "react-router-dom";

import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { Pagination } from "@/components/common/pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { Select } from "@/components/ui/select";
import { adminApi } from "@/features/admin/api";
import { invalidateNotificationQueries } from "@/features/notifications/query-keys";
import {
  createUserSchema,
  roleChangeSchema,
  type CreateUserFormValues,
  type RoleChangeFormValues,
} from "@/features/admin/schemas";
import { formatDate } from "@/lib/format";
import { getApiErrorMessage } from "@/services/api-client";
import type { UserDetailData, UserRole } from "@/types/api";

const PAGE_SIZE = 10;

const roleOptions: UserRole[] = ["CUSTOMER", "AGENT", "ADMIN"];

function isUserRole(value: string): value is UserRole {
  return value === "CUSTOMER" || value === "AGENT" || value === "ADMIN";
}

function displayName(user: UserDetailData): string {
  return [user.first_name, user.last_name].filter(Boolean).join(" ");
}

function accountStatus(user: UserDetailData): "Deleted" | "Active" | "Deactivated" {
  if (user.deleted_at) {
    return "Deleted";
  }
  return user.is_active ? "Active" : "Deactivated";
}

export function AdminUsersPage() {
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  return (
    <div className="space-y-10">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-coral">
          Administration
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          User management
        </h1>
        <p className="mt-3 max-w-3xl text-muted-foreground">
          Create accounts, review account details, and manage roles and account status.
          All changes are validated by the backend before being displayed as complete.
        </p>
      </header>

      <CreateUserForm />
      <UserDirectory onSelect={setSelectedUserId} />

      {selectedUserId ? (
        <UserDetailsPanel
          userId={selectedUserId}
          onClose={() => setSelectedUserId(null)}
        />
      ) : null}
    </div>
  );
}

function CreateUserForm() {
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      first_name: "",
      last_name: "",
      email: "",
      password: "",
      role: "CUSTOMER",
    },
  });

  const createMutation = useMutation({
    mutationFn: (values: CreateUserFormValues) =>
      adminApi.createUser({
        first_name: values.first_name.trim(),
        last_name: values.last_name?.trim() || undefined,
        email: values.email.trim(),
        password: values.password,
        role: values.role,
      }),
    onSuccess: async (response) => {
      setNotice(
        `${response.data.role} account created for ${response.data.email}.`,
      );
      reset({
        first_name: "",
        last_name: "",
        email: "",
        password: "",
        role: "CUSTOMER",
      });
      await queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      await queryClient.invalidateQueries({ queryKey: ["admin", "user-summary"] });
      await invalidateNotificationQueries(queryClient);
    },
  });

  const onSubmit = async (values: CreateUserFormValues) => {
    setNotice("");
    try {
      await createMutation.mutateAsync(values);
    } catch (error) {
      setError("root", {
        message: getApiErrorMessage(error, "The account could not be created."),
      });
    }
  };

  const createError =
    errors.root?.message ??
    (createMutation.isError
      ? getApiErrorMessage(createMutation.error, "The account could not be created.")
      : "");

  return (
    <Card className="p-6">
      <div className="mb-5">
        <h2 className="text-xl font-semibold tracking-tight">Create an account</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Use this administrator-managed form to create customer, agent, or administrator accounts.
        </p>
      </div>

      {createError ? (
        <div className="mb-5">
          <ErrorState message={createError} />
        </div>
      ) : null}

      {notice ? (
        <p role="status" className="mb-5 text-sm font-medium text-primary">
          {notice}
        </p>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="admin-create-first-name">First name</Label>
            <Input
              id="admin-create-first-name"
              autoComplete="off"
              aria-invalid={Boolean(errors.first_name)}
              {...register("first_name")}
            />
            {errors.first_name?.message ? (
              <p role="alert" className="text-sm text-destructive">
                {errors.first_name.message}
              </p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="admin-create-last-name">Last name</Label>
            <Input
              id="admin-create-last-name"
              autoComplete="off"
              aria-invalid={Boolean(errors.last_name)}
              {...register("last_name")}
            />
            {errors.last_name?.message ? (
              <p role="alert" className="text-sm text-destructive">
                {errors.last_name.message}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="admin-create-email">Email</Label>
            <Input
              id="admin-create-email"
              type="email"
              autoComplete="off"
              aria-invalid={Boolean(errors.email)}
              {...register("email")}
            />
            {errors.email?.message ? (
              <p role="alert" className="text-sm text-destructive">
                {errors.email.message}
              </p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="admin-create-role">Role</Label>
            <Select id="admin-create-role" {...register("role")}>
              {roleOptions.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </Select>
            {errors.role?.message ? (
              <p role="alert" className="text-sm text-destructive">
                {errors.role.message}
              </p>
            ) : null}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="admin-create-password">Password</Label>
          <PasswordInput
            id="admin-create-password"
            autoComplete="new-password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "admin-create-password-error" : undefined}
            {...register("password")}
          />
          {errors.password?.message ? (
            <p
              id="admin-create-password-error"
              role="alert"
              className="text-sm text-destructive"
            >
              {errors.password.message}
            </p>
          ) : null}
        </div>

        <Button type="submit" disabled={isSubmitting || createMutation.isPending}>
          {isSubmitting || createMutation.isPending ? "Creating account" : "Create account"}
        </Button>
      </form>
    </Card>
  );
}

function UserDirectory({ onSelect }: { onSelect: (userId: string) => void }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("search") ?? "";
  const roleParam = searchParams.get("role") ?? "";
  const statusParam = searchParams.get("is_active") ?? "";
  const pageParam = Number.parseInt(searchParams.get("page") ?? "1", 10);
  const page = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;
  const role = isUserRole(roleParam) ? roleParam : "";
  const isActive =
    statusParam === "true" ? true : statusParam === "false" ? false : "";

  const [searchInput, setSearchInput] = useState(search);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  const usersQuery = useQuery({
    queryKey: ["admin", "users", { search, role, isActive, page, pageSize: PAGE_SIZE }],
    queryFn: () =>
      adminApi.listUsers({
        page,
        pageSize: PAGE_SIZE,
        search: search || undefined,
        role: role || undefined,
        isActive,
      }),
  });

  const updateFilters = (patch: Record<string, string>) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(patch)) {
      if (value) {
        next.set(key, value);
      } else {
        next.delete(key);
      }
    }
    next.set("page", "1");
    setSearchParams(next);
  };

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateFilters({ search: searchInput.trim() });
  };

  const goToPage = (nextPage: number) => {
    const next = new URLSearchParams(searchParams);
    next.set("page", String(nextPage));
    setSearchParams(next);
  };

  const users = usersQuery.data?.data ?? [];
  const pagination = usersQuery.data?.pagination;

  return (
    <section aria-labelledby="user-directory-heading" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="user-directory-heading" className="text-xl font-semibold tracking-tight">
            User directory
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Search by name or email, then filter by role and account status.
          </p>
        </div>
        <form onSubmit={handleSearch} className="flex w-full max-w-md flex-wrap gap-2">
          <div className="min-w-[12rem] flex-1 space-y-2">
            <Label htmlFor="admin-user-search">Search users</Label>
            <Input
              id="admin-user-search"
              value={searchInput}
              placeholder="Name or email"
              onChange={(event) => setSearchInput(event.target.value)}
            />
          </div>
          <Button type="submit" className="self-end">
            Search
          </Button>
        </form>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="admin-user-role-filter">Role filter</Label>
          <Select
            id="admin-user-role-filter"
            value={role}
            onChange={(event) => updateFilters({ role: event.target.value })}
          >
            <option value="">All roles</option>
            {roleOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="admin-user-status-filter">Status filter</Label>
          <Select
            id="admin-user-status-filter"
            value={statusParam}
            onChange={(event) => updateFilters({ is_active: event.target.value })}
          >
            <option value="">All statuses</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </Select>
        </div>
      </div>

      {usersQuery.isPending ? (
        <LoadingState label="Loading users" />
      ) : usersQuery.isError ? (
        <ErrorState
          message="The user directory could not be loaded."
          onRetry={() => void usersQuery.refetch()}
        />
      ) : users.length === 0 ? (
        <EmptyState
          title="No accounts found"
          description="Try a different search term or clear the current filters."
        />
      ) : (
        <Card className="divide-y divide-border">
          <ul>
            {users.map((user) => (
              <li
                key={user.id}
                className="flex flex-wrap items-center justify-between gap-4 p-4"
              >
                <div className="min-w-0">
                  <p className="font-medium">{displayName(user)}</p>
                  <p className="text-sm text-muted-foreground">{user.email}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Created {formatDate(user.created_at)} · Updated {formatDate(user.updated_at)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">{user.role}</Badge>
                  <Badge variant="outline">{accountStatus(user)}</Badge>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onSelect(user.id)}
                  >
                    View details for {displayName(user)}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {pagination ? (
        <Pagination
          page={page}
          totalPages={pagination.total_pages}
          onPageChange={goToPage}
        />
      ) : null}
    </section>
  );
}

type RoleConfirmation = { user: UserDetailData; role: UserRole };
type LifecycleAction = "activate" | "deactivate" | "soft-delete" | "restore";
type LifecycleConfirmation = { user: UserDetailData; action: LifecycleAction };

function UserDetailsPanel({
  userId,
  onClose,
}: {
  userId: string;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [roleConfirmation, setRoleConfirmation] =
    useState<RoleConfirmation | null>(null);
  const [lifecycleConfirmation, setLifecycleConfirmation] =
    useState<LifecycleConfirmation | null>(null);

  const detailQuery = useQuery({
    queryKey: ["admin", "user", userId],
    queryFn: () => adminApi.getUser(userId),
  });

  const refreshAccount = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin", "user", userId] }),
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] }),
      queryClient.invalidateQueries({ queryKey: ["admin", "user-summary"] }),
      invalidateNotificationQueries(queryClient),
    ]);
  };

  const roleMutation = useMutation({
    mutationFn: ({
      userId: targetId,
      role,
    }: {
      userId: string;
      role: UserRole;
    }) => adminApi.changeRole(targetId, role),
    onSuccess: async () => {
      setNotice("Role updated successfully.");
      await refreshAccount();
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({
      userId: targetId,
      isActive,
    }: {
      userId: string;
      isActive: boolean;
    }) => adminApi.updateStatus(targetId, isActive),
    onSuccess: async (response) => {
      setNotice(
        response.data.is_active ? "Account activated." : "Account deactivated.",
      );
      await refreshAccount();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (targetId: string) => adminApi.deleteUser(targetId),
    onSuccess: async () => {
      setNotice("Account soft-deleted.");
      await refreshAccount();
    },
  });

  const restoreMutation = useMutation({
    mutationFn: (targetId: string) => adminApi.restoreUser(targetId),
    onSuccess: async () => {
      setNotice("Account restored.");
      await refreshAccount();
    },
  });

  const busy =
    roleMutation.isPending ||
    statusMutation.isPending ||
    deleteMutation.isPending ||
    restoreMutation.isPending;

  const clearFeedback = () => {
    setNotice("");
    setActionError("");
  };

  const reviewRoleChange = (role: UserRole) => {
    clearFeedback();
    const user = detailQuery.data?.data;
    if (!user) {
      return;
    }
    if (user.role === role) {
      setNotice("Select a different role to review a change.");
      return;
    }
    setRoleConfirmation({ user, role });
  };

  const confirmRoleChange = async () => {
    if (!roleConfirmation) {
      return;
    }
    const confirmation = roleConfirmation;
    setRoleConfirmation(null);
    clearFeedback();
    try {
      await roleMutation.mutateAsync({
        userId: confirmation.user.id,
        role: confirmation.role,
      });
    } catch (error) {
      setActionError(getApiErrorMessage(error, "The role could not be changed."));
    }
  };

  const confirmLifecycle = async () => {
    if (!lifecycleConfirmation) {
      return;
    }
    const { user, action } = lifecycleConfirmation;
    setLifecycleConfirmation(null);
    clearFeedback();
    try {
      if (action === "activate") {
        await statusMutation.mutateAsync({ userId: user.id, isActive: true });
      } else if (action === "deactivate") {
        await statusMutation.mutateAsync({ userId: user.id, isActive: false });
      } else if (action === "soft-delete") {
        await deleteMutation.mutateAsync(user.id);
      } else {
        await restoreMutation.mutateAsync(user.id);
      }
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, "The account status could not be updated."),
      );
    }
  };

  let details: ReactNode = null;

  if (detailQuery.isPending) {
    details = <LoadingState label="Loading account details" />;
  } else if (detailQuery.isError) {
    details = (
      <ErrorState
        message="The account details could not be loaded."
        onRetry={() => void detailQuery.refetch()}
      />
    );
  } else {
    const user = detailQuery.data?.data;
    if (!user) {
      details = <ErrorState message="The account details are unavailable." />;
    } else {
      const status = accountStatus(user);
      details = (
        <div className="space-y-6">
          <dl className="grid gap-4 sm:grid-cols-2">
            <DetailItem label="Email" value={user.email} />
            <DetailItem label="Role" value={user.role} />
            <DetailItem label="Account status" value={status} />
            <DetailItem label="Created" value={formatDate(user.created_at)} />
            <DetailItem label="Last updated" value={formatDate(user.updated_at)} />
            <DetailItem
              label="Last login"
              value={formatDate(user.last_login_at)}
            />
          </dl>

          <RoleChangeForm user={user} onReview={reviewRoleChange} />

          <div className="border-t border-border pt-5">
            <h3 className="text-sm font-semibold">Account lifecycle</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Security-sensitive actions require confirmation and are applied only after the backend responds.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {status === "Deleted" ? (
                <Button
                  type="button"
                  onClick={() => setLifecycleConfirmation({ user, action: "restore" })}
                  disabled={busy}
                >
                  Restore account
                </Button>
              ) : status === "Active" ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setLifecycleConfirmation({ user, action: "deactivate" })
                  }
                  disabled={busy}
                >
                  Deactivate account
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={() => setLifecycleConfirmation({ user, action: "activate" })}
                  disabled={busy}
                >
                  Activate account
                </Button>
              )}

              {status !== "Deleted" ? (
                <Button
                  type="button"
                  variant="outline"
                  className="border-destructive text-destructive hover:bg-destructive/10"
                  onClick={() =>
                    setLifecycleConfirmation({ user, action: "soft-delete" })
                  }
                  disabled={busy}
                >
                  Soft-delete account
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      );
    }
  }

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Account details</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Confirm changes before they are sent to the backend.
          </p>
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={onClose}>
          Close details
        </Button>
      </div>

      <div className="mt-6 space-y-5">
        {actionError ? <ErrorState message={actionError} /> : null}
        {notice ? (
          <p role="status" className="text-sm font-medium text-primary">
            {notice}
          </p>
        ) : null}
        {details}
      </div>

      {roleConfirmation ? (
        <ConfirmDialog
          title="Confirm role change"
          description={`Change role from ${roleConfirmation.user.role} to ${roleConfirmation.role} for ${displayName(roleConfirmation.user)} (${roleConfirmation.user.email}). Changing a role changes this user's permissions. The backend validates every role change, including last-active-administrator protection.`}
          confirmLabel="Confirm role change"
          busy={busy}
          onConfirm={() => void confirmRoleChange()}
          onCancel={() => setRoleConfirmation(null)}
        />
      ) : null}

      {lifecycleConfirmation ? (
        <ConfirmDialog
          {...lifecycleDialog(lifecycleConfirmation)}
          busy={busy}
          onConfirm={() => void confirmLifecycle()}
          onCancel={() => setLifecycleConfirmation(null)}
        />
      ) : null}
    </Card>
  );
}

function RoleChangeForm({
  user,
  onReview,
}: {
  user: UserDetailData;
  onReview: (role: UserRole) => void;
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RoleChangeFormValues>({
    resolver: zodResolver(roleChangeSchema),
    defaultValues: { role: user.role },
  });

  useEffect(() => {
    reset({ role: user.role });
  }, [reset, user.id, user.role]);

  return (
    <form
      onSubmit={handleSubmit((values) => onReview(values.role))}
      className="space-y-3 border-t border-border pt-5"
      noValidate
    >
      <div>
        <h3 className="text-sm font-semibold">Change role</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Current role: <strong>{user.role}</strong>. Select a proposed role to review the change.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="admin-user-new-role">New role</Label>
          <Select id="admin-user-new-role" {...register("role")}>
            {roleOptions.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </Select>
          {errors.role?.message ? (
            <p role="alert" className="text-sm text-destructive">
              {errors.role.message}
            </p>
          ) : null}
        </div>
        <Button type="submit" variant="outline">
          Review role change
        </Button>
      </div>
    </form>
  );
}

function lifecycleDialog(confirmation: LifecycleConfirmation) {
  const { action, user } = confirmation;
  const target = `${displayName(user)} (${user.email})`;

  if (action === "activate") {
    return {
      title: "Activate account",
      description: `Reactivate ${target}? The account will be active again and able to authenticate.`,
      confirmLabel: "Confirm activation",
      destructive: false,
    };
  }

  if (action === "deactivate") {
    return {
      title: "Deactivate account",
      description: `Deactivate ${target}? This account will no longer be able to authenticate or access protected features. The account record and its history are retained.`,
      confirmLabel: "Confirm deactivation",
      destructive: true,
    };
  }

  if (action === "soft-delete") {
    return {
      title: "Soft-delete account",
      description: `Soft-delete ${target}? This is a soft deletion, not permanent erasure. The account will no longer be able to authenticate, and retained history remains available to authorized administrators.`,
      confirmLabel: "Confirm soft-delete",
      destructive: true,
    };
  }

  return {
    title: "Restore account",
    description: `Restore ${target}? The soft deletion will be reversed and the account will become active again.`,
    confirmLabel: "Confirm restore",
    destructive: false,
  };
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 text-sm">{value}</dd>
    </div>
  );
}
