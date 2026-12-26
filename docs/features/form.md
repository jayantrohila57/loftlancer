# Forms and fields

This policy applies throughout the application: apps, modules, and reusable features.

## Form Kit migration

- Build new managed forms with the installed Feature Kit `FormKit` from `@features/form-kit`; it owns validation, submission, pending state, error focus and reset. Use its controller/render APIs to compose field controls. The application owns domain schema, API calls, authorization and persistence.
- Use the published layout plugin (`@features/form-kit/layout`) for reusable `FormShell` and `FormSection` composition. Keep Loftlancer's existing shared `@packages/ui` primitives and visual styling; do not install another Button or Input implementation.
- Existing migrations that still need Loftlancer's app-owned field control API may use the private `@features/form/composition` application-specific layout composition. It delegates to the released Form Kit lifecycle and layout. Do not introduce new roots from the old `@features/form` `FormKit`, or publish the migration adapter as a new kit.
- Keep existing explicit confirmation semantics for consequential actions. A conversion to a native form must not turn incidental Enter input into an account, organization, authorization or spend-setting mutation. No-data navigation forms can retain native browser/server-action semantics.

## Field Kit (separate migration phase)

- The already installed `@features/field-kit` pilot TextField is reusable independently of a form. Existing standalone `FieldKit`/`FieldKit.Field` groups and custom app-owned controls from `@features/form` remain deliberately until the field migration. Use the same React Hook Form context when composing them into a managed form.
- Prefer published compatible field plugins rather than creating one-off alternate contracts. A custom field adapter must preserve value ownership, validation/focus, accessible labels and disabled/read-only behavior. Keep it reusable and domain-independent; consuming modules own their domain-specific behavior.
- Do not add another form lifecycle or recreate shared UI primitives in business components. Form and Field Kit may compose existing `@packages/ui` controls; migrated custom-field integrations should participate in the real form controller contract.

See the [phase-one verification report](../verify/feature-kit-form-migration.md), [installed Form Kit README](../../features/form-kit/README.md), and [retained field API README](../../features/form/README.md).
