# Firestore Database Schema

All collection shapes and validation bounds are declared in `firebase-blueprint.json` and enforced by `firestore.rules`.

## Design Justifications
- **Users split (`users` + `userPrivate`)**: Isolates PII (`email`, `studentRegistrationNumber`, `rejectionReason`, `suspensionReason`) so non-owners can never read private identity fields.
- **Top-level `answers`**: Chosen instead of question subcollections to allow administrative moderation queries (`status == 'hidden'`) across all answers and simpler deterministic `votes/{answerId}_{uid}` cross-document checks.
- **Deterministic vote document IDs**: `{answerId}_{uid}` guarantees at most one active upvote per user per answer at the database level, atomically paired with `answers/{answerId}.voteCount` via `runTransaction` + `getAfter()`/`existsAfter()`.
- **Bounded search tokens**: `questions.searchTokens` stores at most 20 normalized Arabic/English keywords for `array-contains` queries.

## Collections Summary
| Collection | Document ID | Access Summary |
|---|---|---|
| `admins` | Firebase UID | Admin get/list/create; never self-deleted. |
| `settings` | `platform` | Public get; Admin write. |
| `users` | Firebase UID | Public-safe fields only (no email/student ID). |
| `userPrivate` | Firebase UID | Owner & Admin only (PII isolated). |
| `roleAssignments` | Generated ID | Admin write; Owner & Admin read. |
| `verificationRequests` | Generated ID | Owner, Admin, and policy-enabled scoped Delegate. |
| `universities` → `modules` | Generated ID | Active docs readable; Admin write; parent `exists()` enforced. |
| `questions` | Generated ID | Verified active users (published) & Admin; soft-deleted only. |
| `answers` | Generated ID | Verified active users (published) & Admin; transactional voteCount. |
| `votes` | `{answerId}_{uid}` | Owner & Admin read; atomic create/delete paired with `answer.voteCount`. |
| `announcements` | Generated ID | Scoped teachers (`moduleId in assignedModuleIds`) & Admins write. |
| `reports` | Generated ID | Verified users create (`open`); Admin reviews/resolves. |
| `moderationActions` | Generated ID | Immutable Admin log. |
| `auditLogs` | Generated ID | Append-only security log (`admin`, `teacher`, `delegate`). |
