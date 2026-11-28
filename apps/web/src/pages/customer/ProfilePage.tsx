import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/features/auth/auth-provider";
import { profileApi } from "@/features/profile/api";
import { formatDate } from "@/lib/format";
import { getApiErrorMessage } from "@/services/api-client";
import type { UserDetailData } from "@/types/api";

const profileSchema = z.object({
  first_name: z.string().trim().min(1, "First name is required").max(100),
  last_name: z.string().trim().max(100),
  phone: z.string().trim().max(30),
  avatar_url: z.string().trim().max(2048),
  timezone: z.string().trim().max(100),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export function ProfilePage() {
  const profileQuery = useQuery({
    queryKey: ["customer", "profile"],
    queryFn: () => profileApi.getMe(),
  });

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-coral">
          Account
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Your profile
        </h1>
        <p className="mt-3 text-muted-foreground">
          Update your personal details. Your email and role cannot be changed here.
        </p>
      </header>

      {profileQuery.isPending ? (
        <LoadingState label="Loading profile" />
      ) : profileQuery.isError ? (
        <ErrorState
          message="Your profile could not be loaded."
          onRetry={() => void profileQuery.refetch()}
        />
      ) : (
        <ProfileForm profile={profileQuery.data.data} />
      )}
    </div>
  );
}

function ProfileForm({ profile }: { profile: UserDetailData }) {
  const queryClient = useQueryClient();
  const { updateUser } = useAuth();
  const [notice, setNotice] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      first_name: profile.first_name,
      last_name: profile.last_name ?? "",
      phone: profile.phone ?? "",
      avatar_url: profile.avatar_url ?? "",
      timezone: profile.timezone ?? "",
    },
  });

  useEffect(() => {
    reset({
      first_name: profile.first_name,
      last_name: profile.last_name ?? "",
      phone: profile.phone ?? "",
      avatar_url: profile.avatar_url ?? "",
      timezone: profile.timezone ?? "",
    });
  }, [profile, reset]);

  const mutation = useMutation({
    mutationFn: (values: ProfileFormValues) =>
      profileApi.updateMe({
        first_name: values.first_name,
        last_name: values.last_name || null,
        phone: values.phone || null,
        avatar_url: values.avatar_url || null,
        timezone: values.timezone || null,
      }),
    onSuccess: async (response) => {
      updateUser({
        id: response.data.id,
        first_name: response.data.first_name,
        last_name: response.data.last_name,
        email: response.data.email,
        role: response.data.role,
      });
      setNotice("Your profile was updated.");
      await queryClient.invalidateQueries({ queryKey: ["customer", "profile"] });
    },
  });

  const onSubmit = async (values: ProfileFormValues) => {
    setNotice("");
    try {
      await mutation.mutateAsync(values);
    } catch (error) {
      setError("root", {
        message: getApiErrorMessage(error, "Your profile could not be updated."),
      });
    }
  };

  return (
    <Card className="p-6">
      <p className="mb-5 rounded-lg bg-secondary/60 p-4 text-sm text-muted-foreground">
        Email: {profile.email} · Member since {formatDate(profile.created_at)}
      </p>
      {errors.root?.message ? (
        <div className="mb-5">
          <ErrorState message={errors.root.message} />
        </div>
      ) : null}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="profile-first-name">First name</Label>
            <Input
              id="profile-first-name"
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
            <Label htmlFor="profile-last-name">Last name</Label>
            <Input id="profile-last-name" {...register("last_name")} />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="profile-phone">Phone number</Label>
          <Input id="profile-phone" {...register("phone")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="profile-timezone">Timezone</Label>
          <Input id="profile-timezone" placeholder="e.g. Asia/Kolkata" {...register("timezone")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="profile-avatar-url">Avatar URL</Label>
          <Input id="profile-avatar-url" type="url" {...register("avatar_url")} />
        </div>

        <Button type="submit" disabled={isSubmitting || mutation.isPending}>
          {isSubmitting || mutation.isPending ? "Saving" : "Save changes"}
        </Button>
        {notice ? (
          <p role="status" className="text-sm text-primary">
            {notice}
          </p>
        ) : null}
      </form>
    </Card>
  );
}
