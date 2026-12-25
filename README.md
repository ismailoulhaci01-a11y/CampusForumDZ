# CampusForum DZ

A verified, module-based bilingual (**English & Arabic**) academic discussion and Q&A platform designed for Algerian universities. Built as a controlled **3–5 user pilot MVP** targeting the no-cost **Firebase Spark plan** with **GitHub Actions** deployments to **Firebase Hosting**.

## Core Capabilities Implemented
- **Authentication & Verification**: Firebase Authentication (Email/Password + verification email + password reset, plus Google Sign-In with explicit affiliation notice). Multi-state verification lifecycle (`pending`, `email_verified`, `pending_manual_review`, `verified`, `rejected`, `suspended`).
- **Role-Based & Scoped Access Control**: Enforced via hardened **Firestore Security Rules** (`firestore.rules`) across `student`, `teacher`, `delegate`, and `admin` roles.
- **Academic Hierarchy**: `University → Faculty → Department → Academic Year → Semester → Module` with full Admin CRUD and bilingual EN/AR display names.
- **Module Q&A Core**: Questions & answers with soft deletion, atomic single-upvote toggle using deterministic `{answerId}_{uid}` vote documents, single accepted answer enforced by ownership rule, and search-before-posting with live TF-IDF similar-question suggestions.
- **Official Announcements**: Reserved strictly for assigned teachers (within their module scope) and administrators, visually distinct from peer discussions.
- **Moderation & Auditability**: Content reporting, admin review queue, content hide/restore, account suspension/reactivation (immediately enforced by rules), immutable `moderationActions`, and append-only `auditLogs`.
- **Bilingual AR/EN & RTL/LTR**: Centralized `src/i18n/translations.ts`, persisted preference, automatic `dir`/`lang` DOM switching.
- **Installable PWA**: Web App Manifest, custom PNG icons (including padded maskable icon), bilingual `offline.html`, in-app install prompt, and strict `NetworkOnly` service-worker policy for Firebase APIs.

## Quick Start
```bash
npm install
npm run dev
```

## Build & Lint
```bash
npm run lint
npm run build
npx eslint firestore.rules
```

## Firebase Console Setup Required for Pilot
1. Enable **Email/Password** sign-in in [Firebase Console → Authentication → Sign-in method](https://console.firebase.google.com/project/buoyant-tome-1tpdm/authentication/providers) (only Google sign-in is enabled automatically by provisioning).
2. Add your GitHub secret `FIREBASE_SERVICE_ACCOUNT_BUOYANT_TOME_1TPDM` to enable the included PR preview and `main` merge workflows under `.github/workflows/`.
3. Sign in as the configured bootstrap administrator (`ismailoulhaci01@gmail.com`) and open **Admin Console → Overview** to optionally load fictional pilot data (`Load Sample Pilot Data (Fictional)`).

## Documentation Index
- [Architecture](docs/ARCHITECTURE.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [ERD (Mermaid)](docs/ERD.md)
- [Operations & API Contract](docs/API.md)
- [Role & Permission Matrix](docs/ROLE_PERMISSION_MATRIX.md)
- [Verification Workflow](docs/VERIFICATION_WORKFLOW.md)
- [Security](docs/SECURITY.md)
- [Testing](docs/TESTING.md)
- [Deployment & Spark Quotas](docs/DEPLOYMENT.md)
- [Known Limitations](docs/KNOWN_LIMITATIONS.md)
- [Startup Deliverables](docs/STARTUP_DELIVERABLES.md)
