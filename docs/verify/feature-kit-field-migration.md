# Feature Kit field migration — release verification

The complete consumer migration builds on development commit `0bad5bb` and the shared Feature Kit plugin contract at `02c3631`. All installed registry fields reuse Loftlancer's existing UI primitives. Form Kit owns the form lifecycle; Loftlancer's card/wizard composition is in `@features/form/composition`, not in the independent Form Kit core. Standalone fields use controlled values without the old form-state wrapper.

- Form and field roots, including Auth sign-in, Studio organization onboarding/settings/search/ownership, Web contact and help, and cross-app module forms were reviewed for direct controls.
- The canonical slug plugin preserves host-owned async availability checks. All mutating operations retain their original permissions, API payloads, and explicit confirmation guards.
- Loftlancer-defined avatar upload and general file uploader plugins share the native chooser. Existing storage queue, authorization, progress, upload and clear callbacks remain owned by Loftlancer. The local phone/URL/search, theme, appearance scale, visual radio, and address-map plugins preserve application-specific behavior.
- Hidden server-action values, anti-spam honeypot, and button-only navigation actions remain native by design. Thirteen previously exposed legacy field implementations have no source consumers and have not been converted; do not describe the entire unused library surface as migrated.

Verification on the Mac: all four app and three kit-package typechecks; seven pre-existing synthetic lifecycle/explicit confirmation tests and five new custom-plugin tests, including MIME/size rejection, upload/persistence rollback, shared file picker, telephone/HTTPS values, and binding contract. These use synthetic data and mocked network/mutations. Browser and authenticated-production workflow coverage is not yet complete.
