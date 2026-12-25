"use client"

import { FormKit } from "@features/form-kit/legacy"
import type { OrganizationSetupV2 } from "@modules/org"
import { organizationSetupSchemaV2 } from "@modules/org"
import { toastManager } from "@packages/ui/components/toast"
import { useFormatter, useLocale, useTranslations } from "next-intl"
import { useMemo, useState } from "react"
import { z } from "zod"
import {
  buildStudioOnboardingCountryOptions,
  buildStudioOnboardingCurrencyOptions,
  buildStudioOnboardingLanguageOptions,
} from "@/shared/onboarding/studio-onboarding-organization-options.client"
import { saveStudioOrganizationProfile } from "./studio-org-management.actions.server"

const basics = organizationSetupSchemaV2.shape.basics
const business = organizationSetupSchemaV2.shape.business.unwrap()
const contact = organizationSetupSchemaV2.shape.contact
const location = organizationSetupSchemaV2.shape.location
const legal = organizationSetupSchemaV2.shape.legal.unwrap()
const branding = organizationSetupSchemaV2.shape.branding.unwrap()
const schema = z.object({
  basics: basics.pick({ type: true, tagline: true, description: true }),
  business: business.pick({
    industry: true,
    category: true,
    website: true,
    portfolioUrl: true,
    businessSize: true,
  }),
  contact: contact.pick({
    primaryEmail: true,
    alternativeEmail: true,
    supportEmail: true,
    businessPhone: true,
    contactPerson: true,
    preferredLanguage: true,
  }),
  location: location.pick({
    countryCode: true,
    city: true,
    stateProvince: true,
    addressLine1: true,
    addressLine2: true,
    postalCode: true,
    timezone: true,
    currencyCode: true,
    defaultLanguage: true,
  }),
  legal: legal.pick({
    skipped: true,
    legalBusinessName: true,
    registrationNumber: true,
    taxIdNumber: true,
    taxIdType: true,
    invoiceLegalName: true,
    legalEntityType: true,
  }),
  branding: branding.pick({
    displayName: true,
    brandColor: true,
    documentFooter: true,
  }),
})

function defaults(setup: OrganizationSetupV2): z.input<typeof schema> {
  return {
    basics: {
      type: setup.basics.type,
      tagline: setup.basics.tagline ?? "",
      description: setup.basics.description ?? "",
    },
    business: {
      industry: setup.business?.industry ?? "",
      category: setup.business?.category ?? "",
      website: setup.business?.website ?? "",
      portfolioUrl: setup.business?.portfolioUrl ?? "",
      businessSize: setup.business?.businessSize ?? "",
    },
    contact: {
      primaryEmail: setup.contact.primaryEmail,
      alternativeEmail: setup.contact.alternativeEmail ?? "",
      supportEmail: setup.contact.supportEmail ?? "",
      businessPhone: setup.contact.businessPhone ?? "",
      contactPerson: setup.contact.contactPerson ?? "",
      preferredLanguage: setup.contact.preferredLanguage ?? "",
    },
    location: {
      countryCode: setup.location.countryCode,
      city: setup.location.city ?? "",
      stateProvince: setup.location.stateProvince ?? "",
      addressLine1: setup.location.addressLine1 ?? "",
      addressLine2: setup.location.addressLine2 ?? "",
      postalCode: setup.location.postalCode ?? "",
      timezone: setup.location.timezone,
      currencyCode: setup.location.currencyCode,
      defaultLanguage: setup.location.defaultLanguage ?? "",
    },
    legal: {
      skipped: setup.legal?.skipped ?? false,
      legalBusinessName: setup.legal?.legalBusinessName ?? "",
      registrationNumber: setup.legal?.registrationNumber ?? "",
      taxIdNumber: setup.legal?.taxIdNumber ?? "",
      taxIdType: setup.legal?.taxIdType ?? "",
      invoiceLegalName: setup.legal?.invoiceLegalName ?? "",
      legalEntityType: setup.legal?.legalEntityType ?? "",
    },
    branding: {
      displayName: setup.branding?.displayName ?? "",
      brandColor: setup.branding?.brandColor ?? "",
      documentFooter: setup.branding?.documentFooter ?? "",
    },
  }
}

export function StudioOrganizationProfile({
  initialSetup,
  organizationId,
  organizationSlug,
}: {
  readonly initialSetup: OrganizationSetupV2
  readonly organizationId: string
  readonly organizationSlug: string
}) {
  const t = useTranslations("ui")
  const locale = useLocale()
  const format = useFormatter()
  const [setup, setSetup] = useState(initialSetup)
  const [revision, setRevision] = useState(0)
  const countryOptions = useMemo(
    () => buildStudioOnboardingCountryOptions(format),
    [format]
  )
  const currencyOptions = useMemo(
    () => buildStudioOnboardingCurrencyOptions(format),
    [format]
  )
  const languageOptions = buildStudioOnboardingLanguageOptions()
  return (
    <FormKit
      key={revision}
      variant="embedded"
      schema={schema}
      defaultValues={defaults(setup)}
      onSubmit={async (patch) => {
        try {
          const pending = saveStudioOrganizationProfile({
            lang: locale,
            slug: organizationSlug,
            organizationId,
            patch,
          })
          const next = await toastManager.promise(pending, {
            loading: t("organizationSettingsSaving"),
            success: t("organizationSettingsSaved"),
            error: t("organizationSettingsSaveError"),
          })
          setSetup(next)
          setRevision((value) => value + 1)
        } catch {
          // Error toast preserves the unsaved form.
        }
      }}
    >
      <FormKit.Section
        title={t("organizationCreateSectionAbout")}
        description={t("organizationCreateSectionAboutDescription")}
      >
        <FormKit.Field
          name="basics.type"
          type="select"
          label={t("organizationType")}
          options={[
            { value: "freelancer", label: t("organizationTypeFreelancer") },
            { value: "studio", label: t("organizationTypeStudio") },
            { value: "agency", label: t("organizationTypeAgency") },
            { value: "company", label: t("organizationTypeCompany") },
          ]}
          required
        />
        <FormKit.Field
          name="basics.tagline"
          type="text"
          label={t("organizationTaglineOptional")}
        />
        <FormKit.Field
          name="basics.description"
          type="textarea"
          label={t("organizationDescriptionOptional")}
          maxLength={500}
        />
      </FormKit.Section>
      <FormKit.Section
        title={t("organizationCreateSectionBusiness")}
        description={t("organizationCreateSectionBusinessDescription")}
      >
        <FormKit.Field
          name="business.industry"
          type="text"
          label={t("organizationIndustryOptional")}
        />
        <FormKit.Field
          name="business.category"
          type="text"
          label={t("organizationCategoryOptional")}
        />
        <FormKit.Field
          name="business.businessSize"
          type="text"
          label={t("organizationBusinessSize")}
        />
        <FormKit.Field
          name="business.website"
          type="url"
          label={t("organizationWebsiteOptional")}
        />
        <FormKit.Field
          name="business.portfolioUrl"
          type="url"
          label={t("organizationPortfolioOptional")}
        />
      </FormKit.Section>
      <FormKit.Section
        title={t("organizationCreateSectionContact")}
        description={t("organizationCreateSectionContactDescription")}
      >
        <FormKit.Field
          name="contact.primaryEmail"
          type="email"
          label={t("organizationPrimaryEmail")}
          description={t("organizationPrimaryEmailDescription")}
          required
        />
        <FormKit.Field
          name="contact.contactPerson"
          type="text"
          label={t("organizationContactPerson")}
        />
        <FormKit.Field
          name="contact.alternativeEmail"
          type="email"
          label={t("organizationAlternativeEmailOptional")}
        />
        <FormKit.Field
          name="contact.supportEmail"
          type="email"
          label={t("organizationSupportEmailOptional")}
        />
        <FormKit.Field
          name="contact.businessPhone"
          type="tel"
          label={t("organizationBusinessPhoneOptional")}
        />
        <FormKit.Field
          name="contact.preferredLanguage"
          type="select"
          label={t("language")}
          options={languageOptions}
        />
      </FormKit.Section>
      <FormKit.Section
        title={t("organizationCreateSectionLocation")}
        description={t("organizationCreateSectionLocationDescription")}
      >
        <FormKit.Field
          name="location.countryCode"
          type="combobox"
          options={countryOptions}
          label={t("organizationCountryCode")}
          required
        />
        <FormKit.Field
          name="location.stateProvince"
          type="text"
          label={t("organizationStateProvince")}
        />
        <FormKit.Field
          name="location.city"
          type="text"
          label={t("organizationCityOptional")}
        />
        <FormKit.Field
          name="location.addressLine1"
          type="text"
          label={t("organizationAddressLine1Optional")}
        />
        <FormKit.Field
          name="location.addressLine2"
          type="text"
          label={t("organizationAddressLine2Optional")}
        />
        <FormKit.Field
          name="location.postalCode"
          type="text"
          label={t("organizationPostalCodeOptional")}
        />
        <FormKit.Field
          name="location.timezone"
          type="select-timezone"
          label={t("organizationTimezone")}
          required
        />
        <FormKit.Field
          name="location.currencyCode"
          type="combobox"
          options={currencyOptions}
          label={t("organizationCurrencyCode")}
          required
        />
        <FormKit.Field
          name="location.defaultLanguage"
          type="select"
          label={t("language")}
          options={languageOptions}
        />
      </FormKit.Section>
      <FormKit.Section
        title={t("organizationCreateSectionLegal")}
        description={t("organizationCreateSectionLegalDescription")}
      >
        <FormKit.Field
          name="legal.skipped"
          type="checkbox"
          label={t("organizationLegalSkipNotApplicable")}
        />
        <FormKit.Field
          name="legal.legalBusinessName"
          type="text"
          label={t("organizationLegalBusinessNameOptional")}
        />
        <FormKit.Field
          name="legal.legalEntityType"
          type="text"
          label={t("organizationLegalEntityType")}
        />
        <FormKit.Field
          name="legal.registrationNumber"
          type="text"
          label={t("organizationRegistrationNumberOptional")}
        />
        <FormKit.Field
          name="legal.taxIdType"
          type="text"
          label={t("organizationTaxIdType")}
        />
        <FormKit.Field
          name="legal.taxIdNumber"
          type="text"
          label={t("organizationTaxIdOptional")}
        />
        <FormKit.Field
          name="legal.invoiceLegalName"
          type="text"
          label={t("organizationInvoiceLegalName")}
        />
      </FormKit.Section>
      <FormKit.Section
        title={t("organizationCreateSectionBranding")}
        description={t("organizationBrandingProfileDescription")}
      >
        <FormKit.Field
          name="branding.displayName"
          type="text"
          label={t("organizationDisplayNameOptional")}
        />
        <FormKit.Field
          name="branding.brandColor"
          type="text"
          label={t("organizationBrandColorOptional")}
        />
        <FormKit.Field
          name="branding.documentFooter"
          type="textarea"
          label={t("organizationDocumentFooter")}
        />
      </FormKit.Section>
      <FormKit.Actions>
        <FormKit.Reset />
        <FormKit.Submit />
      </FormKit.Actions>
    </FormKit>
  )
}
