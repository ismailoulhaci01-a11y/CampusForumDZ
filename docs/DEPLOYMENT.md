# Deployment & Spark Plan Operations

## Target Environment
- **Firebase Project ID**: `buoyant-tome-1tpdm`
- **Firestore Database ID**: `ai-studio-446c8bd9-feb6-4cd8-91fc-3040fbe837be`
- **Plan**: Firebase **Spark** (no-cost tier — no billing linked).

## Required One-Time Setup
1. **Enable Email/Password Authentication** in [Firebase Console](https://console.firebase.google.com/project/buoyant-tome-1tpdm/authentication/providers): enable **Email/Password** (Google sign-in is enabled by provisioning).
2. **Deploy Composite Indexes** (using Firebase CLI locally):
   ```bash
   npx firebase deploy --only firestore:indexes
   ```
3. **Connect GitHub Actions** (`.github/workflows/firebase-hosting-merge.yml` and `firebase-hosting-pull-request.yml`):
   - Generate a Firebase service account key with Hosting Admin permission (or run `npx firebase init hosting:github`).
   - Save it in your GitHub repository secret named `FIREBASE_SERVICE_ACCOUNT_BUOYANT_TOME_1TPDM`.
   - Pull requests automatically deploy to preview channels; merges to `main` deploy to the live channel.

## Spark Quota & Backup Note
- **Quotas**: Spark free-tier quotas reset daily (midnight Pacific). Exceeding daily read/write/hosting quotas temporarily pauses the affected product until the next reset — Spark is **not** unlimited free usage.
- **Backups**: Automated managed Firestore exports require the Blaze plan. During the Spark pilot, periodically export collections manually using a local script with appropriate credentials and store exports securely outside Git.
