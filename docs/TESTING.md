# Testing Guide & Verification Status

## Checks Executed in Build Environment
- **TypeScript check (`npm run lint`)**: Verified during final build check.
- **Production Vite + PWA build (`npm run build`)**: Verified during final build check.
- **Firestore Security Rules static audit (`npx eslint firestore.rules`)**: Executed with `@firebase/eslint-plugin-security-rules` (exit code 0, zero reported errors).
- **Rules deployment**: Previously deployed to the initial Starter Tier project; **must be deployed to `campusforum-dz-pilot` / `(default)`** via Firebase Console or `npx firebase deploy --only firestore:rules,firestore:indexes`.

## Checks Requiring Local Firebase Emulator / Manual Verification
Because the build container does not run the Java-based Firebase Local Emulator Suite or headless Chromium against live user credentials, the following tests are **prepared but not auto-executed in this container**:
1. **Emulator Security Rules Suite (`firestore.rules.test.ts`)**:
   ```bash
   npm install -D @firebase/rules-unit-testing vitest
   npx firebase emulators:exec --only firestore "npx vitest run firestore.rules.test.ts"
   ```
2. **Manual Pilot Verification Checklist (3–5 invited testers)**:
   - Register a student account and confirm unverified users cannot read/post Q&A.
   - Verify email via Firebase Authentication and submit a verification request.
   - Sign in as Admin (`ismailoulhaci01@gmail.com`), load fictional pilot data, approve the student, and assign a teacher + delegate.
   - Confirm student cannot publish official announcements or elevate their role.
   - Confirm teacher can publish only within their assigned module scope.
   - Confirm delegate cannot approve their own request or out-of-scope requests.
   - Confirm single-upvote toggle prevents duplicates and question authors control single accepted answer.
   - Toggle suspension on a test account and confirm immediate permission denial on write attempts.
   - Switch between English (LTR) and Arabic (RTL) across desktop and mobile viewports.
   - Test offline banner and PWA install prompt (Chrome/Edge desktop & Android, iOS Safari guide).
