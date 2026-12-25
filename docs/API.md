# Application Operations & Firestore Contract

Because this Spark pilot uses the Firebase Client SDK directly protected by `firestore.rules`, every operation below acts as the application's data contract.

| Operation | Auth / Role / Scope | Collections Touched | Rule & Integrity Guarantee |
|---|---|---|---|
| `fetchAcademicTree` | Any signed-in or public (active only) | `universities`..`modules` | `active == true` for non-admins; bounded `limit(100)`. |
| `submitVerificationRequest` | Active signed-in user | `verificationRequests`, `userPrivate`, `users` | Forces `status: 'pending'`, isolates student ID, forbids self-`verified`. |
| `reviewVerificationRequest` | Admin or scoped Delegate (when enabled) | `verificationRequests`, `users`, `userPrivate`, `auditLogs` | Blocks `request.uid == reviewer.uid`; scope enforced on `get` & `list`. |
| `createQuestion` | Verified active user | `questions` | Verifies `moduleId` exists, `authorId == auth.uid`, `status == 'published'`. |
| `createAnswer` | Verified active user | `answers`, `questions` | Transaction adds answer & increments `answerCount`. |
| `toggleAnswerVote` | Verified active user | `votes`, `answers` | Deterministic `{answerId}_{uid}` + `getAfter()`/`existsAfter()` delta `±1`. |
| `setAcceptedAnswer` | Question author or Admin | `questions` | Rules confirm target answer exists & belongs to `questionId`. |
| `searchQuestions` | Verified active user or Admin | `questions` | `status == 'published'` + `searchTokens array-contains` + module filter. |
| `createAnnouncement` | Assigned teacher or Admin | `announcements`, `auditLogs` | Teacher must have `moduleId in assignedModuleIds`. |
| `createReport` | Verified active user | `reports` | Forces `status: 'open'`, `reporterId == auth.uid`. |
| `moderateContentStatus` | Admin only | `questions`/`answers`, `moderationActions`, `auditLogs` | Immutable moderation & audit records. |
| `setUserSuspensionAdmin` | Admin only | `users`, `userPrivate`, `moderationActions`, `auditLogs` | Immediately blocks all protected rule checks even with old ID token. |
