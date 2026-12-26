# Field Kit and plugins

Registry fields share Loftlancer's UI primitives and the current Feature Kit field and localization contracts. Standard fields are under `src/fields`; shared and Loftlancer-authored plugins are under `src/plugins`. Custom avatar and file uploaders are Loftlancer-owned and share a chooser; storage authorization, persistence and upload progress stay in their existing consumers. Plugins are controlled field components and do not import Form Kit.
