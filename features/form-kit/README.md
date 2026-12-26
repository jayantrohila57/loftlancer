# Form Kit

Installed from Feature Kit's workspace registry and adapted only to the existing Loftlancer shared UI components. The independent core owns form state, schemas, validation, pending state, error mapping/focus, submission and reset. `FormKit.bindField` binds a controlled field without importing its implementation.

Loftlancer's card/wizard layout is composed in `@features/form/composition`. It is not part of the reusable core. See [migration verification](../../docs/verify/feature-kit-field-migration.md).
