"use client"

import { TextField } from "@features/field-kit"
import { FormKit } from "@features/form-kit"
import { AuthSessionEndedNotice } from "@modules/auth"
import { authClient } from "@packages/better-auth/client"
import { Badge } from "@packages/ui/components/badge"
import { Button } from "@packages/ui/components/button"
import { toastManager } from "@packages/ui/components/toast"
import { InfoIcon } from "lucide-react"
import { useFormatter, useLocale, useTranslations } from "next-intl"
import type { ReactNode } from "react"
import { useState } from "react"
import { api } from "../../hooks/profile.api"
import { useProfileClientMounted } from "../../hooks/profile.client-mounted.client"
import { profileAccountProfileLayout } from "../profile.account-profile-layout"
import { ProfileAccountPersonalSkeleton } from "../profile.account-profile-skeleton"
import type { ProfilePersonalFormValues } from "./profile.account-personal.schema.client"
import { createProfilePersonalFormSchema } from "./profile.account-personal.schema.client"
import { ProfileAccountPersonalEmailChange } from "./profile.account-personal-email.client"
import { ProfileAccountPersonalResendVerification } from "./profile.account-personal-verify-email.client"

function PersonalSection({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <section className="grid w-full grid-cols-6 gap-4 border-b border-border pb-6 last:border-b-0 last:pb-0">
      <div className="col-span-2 w-full space-y-1">
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="col-span-4 w-full min-w-0 self-start overflow-x-clip text-left">
        {children}
      </div>
    </section>
  )
}

export function ProfileAccountPersonal() {
  const t = useTranslations("ui")
  const locale = useLocale()
  const profileSchema = createProfilePersonalFormSchema(t)

  const format = useFormatter()
  const mounted = useProfileClientMounted()
  const updateProfile = api.profile.useUpdateProfile()
  const { data, isPending, error, refetch } = authClient.useSession()
  const [editingPersonal, setEditingPersonal] = useState(false)

  async function save({ name }: ProfilePersonalFormValues) {
    if (!editingPersonal) return
    await updateProfile.mutateAsync({ name })
    setEditingPersonal(false)
    toastManager.add({ title: t("profileUpdated"), type: "success" })
  }

  const { personal: personalLayout } = profileAccountProfileLayout

  if (!mounted || isPending) {
    return <ProfileAccountPersonalSkeleton />
  }

  if (error) {
    return (
      <div className={personalLayout.panelShell}>
        <p className="text-sm text-muted-foreground">
          {t("unableToLoadYourProfile")}{" "}
          <button type="button" className="underline" onClick={() => refetch()}>
            {t("tryAgain")}
          </button>
        </p>
      </div>
    )
  }

  if (!data?.user) {
    return (
      <div className={personalLayout.panelShell}>
        <AuthSessionEndedNotice />
      </div>
    )
  }

  return (
    <div className={personalLayout.panelShell}>
      <FormKit
        className={profileAccountProfileLayout.embeddedForm}
        lang={locale}
        fallbackError={t("couldNotUpdateYourName")}
        key={`${data.user.id}:${data.user.name}:${data.user.email}:${editingPersonal}`}
        schema={profileSchema}
        defaultValues={{ name: data.user.name, email: data.user.email }}
        onSubmit={save}
      >
        {({ control, formState }) => (
          <>
            <PersonalSection
              title={t("name")}
              description={t("thisNameAppearsOnYourAccount")}
            >
              <FormKit.Field
                control={control}
                name="name"
                render={({ field, fieldState }) => (
                  <TextField
                    type="text"
                    name={field.name}
                    label={t("displayName")}
                    required
                    readOnly={!editingPersonal}
                    disabled={formState.isSubmitting}
                    value={field.value}
                    onValueChange={field.onChange}
                    onBlur={field.onBlur}
                    ref={field.ref}
                    error={fieldState.error?.message}
                  />
                )}
              />
            </PersonalSection>
            <PersonalSection
              title={t("email")}
              description={t("yourAccountEmailAddress")}
            >
              <FormKit.Field
                control={control}
                name="email"
                render={({ field }) => (
                  <TextField
                    type="email"
                    name={field.name}
                    label={
                      <span className="inline-flex flex-wrap items-center gap-2">
                        {t("emailAddress")}{" "}
                        <Badge
                          variant={
                            data.user.emailVerified ? "success" : "secondary"
                          }
                        >
                          {data.user.emailVerified
                            ? t("verified")
                            : t("notVerified")}
                        </Badge>
                        {!data.user.emailVerified ? (
                          <ProfileAccountPersonalResendVerification
                            email={data.user.email}
                          />
                        ) : null}
                      </span>
                    }
                    readOnly
                    value={field.value}
                    onValueChange={field.onChange}
                    onBlur={field.onBlur}
                    ref={field.ref}
                  />
                )}
              />
              <div className="mt-3">
                <ProfileAccountPersonalEmailChange
                  currentEmail={data.user.email}
                />
              </div>
            </PersonalSection>
            <FormKit.Actions className={profileAccountProfileLayout.actions}>
              {editingPersonal ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={formState.isSubmitting}
                    onClick={() => setEditingPersonal(false)}
                  >
                    {t("cancel")}
                  </Button>
                  <FormKit.Submit pendingChildren={t("submitting")}>
                    {t("submit")}
                  </FormKit.Submit>
                </>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingPersonal(true)}
                >
                  {t("edit")}
                </Button>
              )}
            </FormKit.Actions>
          </>
        )}
      </FormKit>
      <div
        className={`${personalLayout.memberAlertSlot} rounded-lg bg-muted/50 p-3 text-sm`}
        role="note"
      >
        <div className="flex items-center gap-2 font-medium">
          <InfoIcon className="size-4" aria-hidden="true" />
          {t("accountMembership")}
        </div>
        <p className="mt-1 text-muted-foreground">
          {t("memberSinceDate", {
            date: format.dateTime(new Date(data.user.createdAt), "longDate"),
          })}
        </p>
      </div>
    </div>
  )
}
