# Security Baseline & Protections

## Safeguards Implemented
- **Deny-by-default Firestore Security Rules (`firestore.rules`)**: Audited with `@firebase/eslint-plugin-security-rules` (exit code 0) and deployed to the provisioned database.
- **No self-assigned privilege or status**: New users are forced to `role: 'student'`, `accountStatus: 'active'`, and unverified status. Admins are determined exclusively via verified bootstrap email (`ismailoulhaci01@gmail.com` with `email_verified == true`) or `/admins/{uid}` documents.
- **Strict PII Isolation**: Email addresses, student registration numbers, rejection notes, and suspension reasons are isolated in `/userPrivate/{uid}` (readable only by owner or admin) and restricted `/verificationRequests/{requestId}`.
- **Immediate Suspension**: `accountStatus == 'suspended'` blocks all protected writes/reads at the rule level even if the user holds an unexpired Firebase ID token.
- **Deterministic Vote Protection & Atomicity**: `{answerId}_{uid}` prevents duplicate upvotes, paired atomically with `answers/{answerId}.voteCount` via `getAfter()`/`existsAfter()`.
- **Safe Rendering & Validation**: React text bindings only (zero `dangerouslySetInnerHTML`), strict Zod schemas synchronized verbatim with `firebase-blueprint.json` bounds, and `X-Content-Type-Options` / `Referrer-Policy` / `HSTS` headers configured in `firebase.json`.
- **Safe PWA Caching**: `vite-plugin-pwa` uses `NetworkOnly` for `firestore.googleapis.com`, `identitytoolkit.googleapis.com`, and `securetoken.googleapis.com` so private academic data is never cached on shared devices.
- **Append-Only Audit & Moderation Logs**: No client role can edit or delete `auditLogs` or `moderationActions`.

## Important Review Notice
AI-generated Firestore Security Rules should always be reviewed by the university's responsible security/IT team and tested against the Firebase Emulator Suite before expanding beyond the 3–5 user pilot.
