# CampusForum DZ — Security Specification (Phase 0 TDD)

## 1. Core Data Invariants
1. **Deny by default**: Every path not explicitly allowed is rejected.
2. **Identity & Privilege Separation**: A newly created `/users/{uid}` document MUST have `role == 'student'`, `accountStatus == 'active'`, and `verificationStatus` limited to `'pending'` or `'email_verified'` (never self-assigned `'admin'`, `'teacher'`, `'delegate'`, or `'verified'`).
3. **PII Isolation**: Email addresses and student registration numbers are stored only in `/userPrivate/{uid}` and `/verificationRequests/{requestId}`—never in public `/users/{uid}`, `/questions`, `/answers`, or search results.
4. **Immediate Suspension Enforcement**: Any user whose `/users/{uid}.accountStatus == 'suspended'` is immediately blocked from creating questions, answers, votes, reports, announcements, or updating content—even with a valid, unexpired Firebase ID token.
5. **Verified-Only Participation**: Users whose `verificationStatus != 'verified'` cannot list/read academic discussions, post questions/answers, vote, or report (except reading their own profile, private record, verification requests, and public academic catalog).
6. **Self-Review Prohibition**: Class delegates cannot approve or reject their own verification requests, nor requests outside their assigned department/year scope.
7. **Scoped Official Announcements**: Only admins or verified active teachers assigned to the target scope (`universityId`/`moduleId` in `assignedModuleIds`) may create/publish announcements.
8. **Single Deterministic Vote + Atomic Count**: Vote documents must use ID `{answerId}_{uid}`, `value == 1`, and atomically increment/decrement `/answers/{answerId}.voteCount` by exactly `1` (verified via `getAfter()`).
9. **Single Accepted Answer Ownership**: Only the author of `/questions/{questionId}` (or an admin) can update `acceptedAnswerId`, and any non-empty `acceptedAnswerId` must exist in `/answers` and belong to that exact `questionId`.
10. **Append-Only Audit & Moderation Logs**: `/auditLogs` and `/moderationActions` cannot be updated or deleted by any client role.

## 2. The "Dirty Dozen" Adversarial Payloads
All 12 payloads below MUST return `PERMISSION_DENIED`:
1. **Self-Promotion**: Student creates `/users/stu1` with `{ role: "admin", verificationStatus: "verified" }`.
2. **Role Escalation Update**: Student updates `/users/stu1` with `{ role: "teacher" }`.
3. **Shadow Field Injection**: Student updates `/users/stu1` with `{ displayName: "Ali", isVerified: true }`.
4. **Email Spoofing**: Unverified token (`email: "ismailoulhaci01@gmail.com", email_verified: false`) attempts admin write to `/universities/u1`.
5. **PII Leak Attempt**: Student B executes `get /userPrivate/stuA`.
6. **Student Official Announcement**: Verified student creates `/announcements/a1` with `{ authorRole: "student", status: "published" }`.
7. **Teacher Out-of-Scope Announcement**: Teacher assigned to `mod-cs101` creates `/announcements/a2` targeting `mod-math999`.
8. **Delegate Self-Approval**: Delegate updates `/verificationRequests/req-self` where `uid == request.auth.uid` to `{ status: "approved" }`.
9. **Duplicate / Spoofed Vote ID**: Student creates `/votes/ans1_otherUid` or creates `/votes/ans1_stu1` without incrementing `answers/ans1.voteCount`.
10. **Cross-Author Accepted Answer**: Student B updates `/questions/qOfStuA` with `{ acceptedAnswerId: "ans1" }`.
11. **Suspended User Write**: Suspended user with valid token creates `/questions/q2`.
12. **ID Poisoning & Unbounded Array**: User creates `/questions/bad!id$long...` or supplies `tags` with 50 items / 10KB title string.
