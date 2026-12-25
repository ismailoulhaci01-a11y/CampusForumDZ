# Verification Workflow

Authentication, identity verification, role, academic scope, and account status are kept strictly separate.

## States
- `pending`: Newly registered, email not yet verified.
- `email_verified`: Firebase Authentication confirmed `email_verified == true`, awaiting institutional validation.
- `pending_manual_review`: User submitted a verification request.
- `verified`: Approved by an Administrator or a policy-enabled scoped Class Delegate.
- `rejected`: Rejected with a recorded reviewer note (stored privately for admin/owner review).
- `suspended`: Account suspended; all protected operations are denied by Firestore Security Rules regardless of token freshness.

## Configurable Routes
All routes are configurable in **Admin Console → Policy Settings** (`settings/platform`):
1. **University Email Verification**: Admin populates `allowedEmailDomains` once confirmed by the university (left empty by default — no invented domains).
2. **Student Registration Number**: Stored exclusively in `userPrivate/{uid}` and `verificationRequests/{requestId}`. Optional regex validation (`studentIdPattern`) can be configured by the university.
3. **Class Delegate Review**: Disabled/enabled via `enableDelegateVerification`. Delegates may review requests strictly inside their assigned university/department/year scope and can never approve their own request.

## Email Delivery Note
Firebase Authentication sends standard email verification and password reset links. Custom university SMTP decision emails are **not configured** in the Spark browser-only pilot (`src/lib/emailProvider.ts` never fakes delivery). Decision updates appear inside the user's Verification Center.
