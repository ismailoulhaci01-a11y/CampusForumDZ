# Architecture Overview

CampusForum DZ is structured as a **client-side modular SPA/PWA** backed directly by **Firebase Authentication** and **Cloud Firestore** under restrictive, deny-by-default **Firestore Security Rules** — eliminating the need for a separate paid backend server during the Spark pilot.

## Module Separation
- `src/types/models.ts` — Shared TypeScript domain interfaces synchronized with `firebase-blueprint.json`.
- `src/lib/firebase.ts` — Firebase SDK initialization (explicit `firestoreDatabaseId`), startup `testConnection()`, structured `handleFirestoreError()`.
- `src/lib/validation.ts` — Zod schemas matching Firestore blueprint `maxLength` and regex constraints verbatim.
- `src/lib/search.ts` — English/Arabic normalization, Firestore `searchTokens` builder, and transparent TF-IDF similar-question ranker.
- `src/lib/emailProvider.ts` — Isolated email/SMTP adapter interface documenting unconfigured Spark status without false success messages.
- `src/i18n/translations.ts` — Centralized English & Arabic translation resources.
- `src/context/` — `LanguageContext` (LTR/RTL & persistence) and `AuthContext` (Firebase Auth gate, live profile/private listeners, RBAC flags).
- `src/services/` — Data-access repositories (`academicService`, `qaService`, `announcementService`, `verificationService`, `moderationService`, `auditService`, `seedService`).
- `src/components/` — Reusable accessible UI primitives, `AppShell`, `PublicHeader`, `ReportModal`, `PWAInstallButton`, `OfflineBanner`, `ErrorBoundary`.
- `src/pages/` — Route-level views covering landing, auth, verification, dashboard, academic browser, module view, ask flow, question detail, search, announcements, profile, teacher workspace, delegate workspace, and admin console.

## Upgrade Path
If institutional scale later requires server-side SMTP, automated SIS/student-ID lookup, or external full-text search (Algolia/Typesense/Meilisearch), those services can sit behind a trusted Cloud Functions/Cloud Run API without altering the React UI or Firestore document shapes.
