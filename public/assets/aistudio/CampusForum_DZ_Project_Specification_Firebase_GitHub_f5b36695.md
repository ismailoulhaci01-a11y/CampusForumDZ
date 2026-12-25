# CampusForum DZ — Complete Project Specification

**Project type:** End-of-cycle graduation project (PFC) / startup-oriented MVP  
**Academic year:** 2026–2027  
**Project title:** CampusForum DZ: Design and Development of a Verified, Module-Based Discussion and Q&A Platform for Algerian Universities  
**Document status:** Master specification — baseline for design, implementation, testing, and evaluation  
**Primary implementation environment:** Google AI Studio — Build mode  
**Document language:** English

---

## Pilot Assumptions (Authoritative for This Version)

- Initial audience: approximately 3–5 invited testers.
- Primary goal: build, deploy, and test the website; this is not yet a public production launch.
- Hosting and backend preference: Firebase with GitHub.
- Billing preference: remain on Firebase Spark/no-cost services; do not enable billing or paid services without explicit approval.
- Database: Cloud Firestore, not Firestore. The data model and all database requirements must therefore be designed for NoSQL.
- Deployment: Firebase Hosting connected to GitHub Actions.
- The architecture must remain upgradeable if the project later grows, but avoid premature complexity now.

## Document Purpose and Authority

This document defines the product, functional requirements, technical architecture, data model, security expectations, user experience, implementation scope, and acceptance criteria for CampusForum DZ.

It is the principal source of truth for implementation. The development agent must preserve the requirements in this document and must not silently remove, reinterpret, or replace them. Where a university-specific policy or external credential is not yet known, the implementation must be configurable and the uncertainty must be documented rather than filled with invented facts.

The project is intended to produce a working, deployable MVP that can be tested with a pilot group. It is not merely a static UI prototype.

## 1. Project Overview

### 1.1 Background and Problem

Students currently exchange academic information through informal channels such as Facebook groups and Telegram channels. These channels are not designed for structured academic knowledge management. Discussions are difficult to organize by academic module, useful answers are quickly buried by continuous feeds, moderation and identity verification are limited, and students may repeatedly ask questions that have already been answered.

### 1.2 Proposed Solution

CampusForum DZ is a secure, structured, bilingual academic discussion and question-and-answer platform for Algerian universities. It organizes academic discussions according to the university structure and allows verified students and authorized staff to ask questions, provide answers, vote on useful answers, identify accepted answers, and access official announcements.

The platform is intended to be hosted and managed under the university's control. The initial delivery target is a deployed MVP validated with a very small pilot group of approximately 3–5 users. The first deployment is for testing and demonstration, not a large-scale public launch.

### 1.3 Product Vision

Create a trusted digital academic community in which university knowledge is organized, searchable, reusable, and connected to the correct academic context.

### 1.4 Primary Goals

1. Provide trusted access for eligible university users.
2. Organize academic content using a clear academic hierarchy.
3. Provide a module-based Q&A experience.
4. Make useful answers discoverable and reusable.
5. Provide a dedicated channel for official announcements.
6. Give authorized users practical moderation and security controls.
7. Provide a responsive bilingual interface in Arabic and English.
8. Deliver an installable Progressive Web App.
9. Produce a working MVP suitable for a controlled pilot.
10. Support the startup dimension through competitor analysis, market survey, Business Model Canvas, and pitch deck deliverables.

### 1.5 Out of Scope for the Core MVP

The following are optional or future enhancements and must not delay the core MVP:
- Similar-question suggestions using TF-IDF.
- A resource repository with teacher validation.
- Advanced usage statistics dashboards.
- AI-generated answers or automatic academic tutoring.
- Payments, subscriptions, or monetization workflows.
- Native iOS or Android applications.
- Complex university SIS/LMS integrations unless a real integration contract becomes available.

## 2. Stakeholders and User Roles

The system has four primary roles.

### 2.1 Student

A student can:
- Register and complete the required verification process.
- Sign in and manage their own profile.
- Browse the academic hierarchy they are authorized to access.
- Browse module discussions.
- Search existing questions.
- Create, edit, and delete their own questions subject to moderation and ownership rules.
- Answer questions.
- Edit or delete their own answers subject to ownership and moderation rules.
- Upvote and, if the product design supports it, remove their own upvote.
- Mark an answer as accepted on a question they own, subject to defined rules.
- Report inappropriate content or accounts.
- View official announcements relevant to their academic scope.
- Change interface language and personal settings.

A student must not gain teacher, delegate, or administrator permissions by changing client-side data or request parameters.

### 2.2 Teacher

A teacher can:
- Use all applicable student discussion features.
- Access the academic modules assigned to them.
- Publish official announcements within their authorized academic scope.
- Manage their own announcements, subject to publication and audit rules.
- Moderate content only if a separate moderation permission is explicitly granted.
- View relevant questions and answers for their assigned modules.

Teacher status does not automatically imply global administrator privileges.

### 2.3 Class Delegate

A class delegate can:
- Use applicable student features.
- Help validate student identity when this validation route is enabled by the university.
- View only the verification requests assigned to their permitted class or academic scope.
- Approve or reject verification requests only when authorized by the configured workflow.
- Provide a reason for rejection and record the decision.
- Never validate their own account or bypass the approval audit trail.

Delegate verification authority must be restricted by academic scope and configurable. The system must not assume that every university grants delegates this authority.

### 2.4 Administrator

An administrator can:
- Manage users, roles, account states, and verification workflows.
- Configure universities, faculties, departments, academic years, semesters, and modules.
- Assign teachers and delegates to their authorized academic scopes.
- Review reports and moderate content.
- Suspend and reactivate accounts.
- Manage official platform settings and allowed university email domains.
- Review audit logs and verification decisions.
- Access administrative dashboards and operational statistics.

Administrative actions must be authorized on the server and recorded in an audit log.

### 2.5 Role and Permission Model

Implement role-based access control (RBAC), with permission checks enforced on the server for every protected operation.

Use a permission matrix as the basis for implementation. The matrix must distinguish:
- Global permissions.
- University-scoped permissions.
- Faculty/department-scoped permissions.
- Year/class-scoped permissions.
- Module-scoped permissions.
- Resource ownership permissions.

Do not rely on hiding UI controls as a security mechanism.

## 3. Trusted Registration, Authentication, and Verification

### 3.1 Registration Eligibility

The project brief requires registration to be restricted to university emails, or validated by student registration number or by a delegate.

Implement configurable verification routes:
1. University email verification.
2. Student registration number validation through an authorized administrative process.
3. Delegate validation where the university enables this route.

The exact email domains, student-number formats, official data sources, and delegate authority rules are institution-specific and must be configurable. Do not invent actual university domains, student-number formats, or access to university databases.

### 3.2 Suggested Verification States

Use explicit account/verification states, such as:
- `pending`
- `email_verified`
- `pending_manual_review`
- `verified`
- `rejected`
- `suspended`

The final state model may be normalized, but it must preserve the distinctions between authentication, identity verification, and account suspension.

A user who has authenticated successfully but has not completed the required identity verification must not receive verified-user privileges.

### 3.3 Verification Workflow

- The user submits registration information.
- The system validates required fields and checks for duplicate accounts.
- If university email verification is enabled, send a verification email and confirm the token securely.
- If manual validation is required, create a verification request.
- An authorized administrator or scoped delegate reviews the request.
- The reviewer approves or rejects it with a recorded decision.
- The system updates the verification status and informs the user.
- Every decision is auditable.

### 3.4 Authentication

Use Firebase Authentication for identity and sign-in where supported by the selected Google AI Studio integration. The application backend must verify authentication tokens before processing protected requests.

Support email/password authentication and email verification. Google sign-in may be offered only if it is configured consistently with the university eligibility policy; Google sign-in alone must not be treated as proof of university affiliation.

Never store plaintext passwords. Do not implement custom password storage when Firebase Authentication is used.

### 3.5 Sessions and Account Safety

- Validate tokens on the server.
- Enforce account suspension and verification state on protected endpoints.
- Apply rate limits to authentication and verification endpoints.
- Avoid leaking whether a particular email is registered in public error messages.
- Use secure secrets management.
- Provide safe sign-out and account recovery flows.

## 4. Academic Structure

### 4.1 Required Hierarchy

The core hierarchy is:

**University → Faculty → Department → Academic Year → Semester → Module**

The original project brief explicitly lists Faculty → Department → Year → Semester → Module. A University entity is included above Faculty to support the project title and potential multi-university expansion. For a single-university pilot, the platform may initially contain one configured university.

### 4.2 Academic Entities

Each academic entity should have:
- A stable unique identifier.
- A display name in English and Arabic where available.
- An active/inactive status.
- Creation and update timestamps.
- Parent-child relationships enforced by the database.

Modules should be associated with the relevant department, academic year, semester, and, where applicable, assigned teachers.

### 4.3 Academic Scoping

Users, questions, announcements, and moderation permissions must be scoped to the appropriate academic entities. A user must not access private or restricted academic records merely by guessing an identifier.

## 5. Core Q&A System

### 5.1 Questions

A question should contain:
- Unique ID.
- Author.
- University and academic scope.
- Module.
- Title.
- Body/content.
- Optional tags.
- Status (for example: published, hidden, deleted, or under review).
- Created and updated timestamps.
- Optional accepted-answer reference.

Question creation must validate required fields, content length, module validity, user eligibility, and authorization.

### 5.2 Answers

An answer should contain:
- Unique ID.
- Related question.
- Author.
- Body/content.
- Status.
- Created and updated timestamps.

Users may edit or delete only their own answers unless an authorized moderator acts under moderation policy. Deletions should preserve auditability; use soft deletion or a moderation status where appropriate.

### 5.3 Voting

- Verified eligible users can upvote an answer.
- A user can have at most one active upvote per answer.
- Duplicate votes must be prevented at the database level.
- Users may remove their own vote if that behavior is enabled.
- Vote totals must be derived from persisted vote records or maintained consistently.
- Users must not vote multiple times by manipulating requests.

### 5.4 Accepted Answer

- The question author may select an accepted answer for their question.
- The server must verify ownership and answer/question relationship.
- Only one accepted answer may exist per question at a time.
- The question author may change or remove the accepted answer, subject to product rules.
- Moderators may intervene only through an explicitly authorized moderation workflow.
- Accepted-answer status must be visible in the UI and accessible to assistive technologies.

### 5.5 Search Before Posting

Provide search so users can find existing questions before creating a new one.

Search should support:
- Question title and body.
- Module and academic scope filters.
- Relevant tags where available.
- Pagination.
- Safe query handling and server-side authorization filtering.

Use Firestore-compatible search for the pilot: indexed exact/prefix and filtered queries where appropriate, with carefully designed query fields and pagination. Do not pretend Firestore provides Firestore-style full-text search. If advanced full-text search becomes necessary, document an optional external search service as a future enhancement. Consider Arabic and English search behavior; document limitations and test both languages. Search results must not reveal content the current user is not authorized to see.

### 5.6 Discussion Experience

A module discussion page should provide:
- Module information and academic context.
- Search within the module.
- Question list with useful sorting/filtering.
- Question detail page.
- Answers and voting.
- Accepted-answer indication.
- Report action.
- Clear empty, loading, and error states.

## 6. Official Announcements

### 6.1 Purpose

Provide a separate, structured board for official academic announcements, distinct from ordinary student discussions.

### 6.2 Publishing Permissions

- Teachers may publish announcements only within their assigned and authorized scope.
- Administrators may publish announcements within their administrative scope.
- Students and delegates must not publish official announcements unless an explicit additional permission is granted.
- The server must verify the author's role and scope.

### 6.3 Announcement Fields

Include:
- Title.
- Body.
- Author.
- Target university/faculty/department/year/semester/module scope.
- Publication date.
- Optional start/end visibility dates.
- Status (draft, published, archived).
- Created and updated timestamps.

### 6.4 Announcement Display

Users should see announcements relevant to their academic scope. Clearly distinguish official announcements from ordinary questions and answers.

## 7. Moderation, Reporting, and Security Operations

### 7.1 Reporting

Users can report questions, answers, announcements, or accounts where appropriate.

A report should include:
- Reporter.
- Target type and target ID.
- Reason/category.
- Optional explanatory details.
- Status (open, under review, resolved, dismissed).
- Reviewer and resolution information.
- Timestamps.

Prevent users from abusing reporting endpoints through rate limits and validation.

### 7.2 Moderation

Authorized moderators/administrators can:
- Review reports.
- Hide or remove content according to policy.
- Restore content where appropriate.
- Suspend or reactivate accounts when authorized.
- Record moderation reasons.
- Review previous moderation actions.

Moderation must be auditable. Do not permanently erase evidence needed for an administrative review unless a documented retention/deletion policy requires it.

### 7.3 Security Requirements

Protect against common web vulnerabilities, including:
- Unsafe database access: use the Firebase client SDK only with strict Firestore Security Rules, and use trusted server-side Firebase Admin SDK operations for privileged actions.
- Cross-site scripting (XSS): escape output, sanitize permitted rich content, and use safe rendering.
- Cross-site request forgery where cookie-based authentication is used.
- Broken access control and insecure direct object references.
- Authentication and session weaknesses.
- Brute force and abuse of public endpoints.
- Unsafe file uploads if attachments are introduced.
- Sensitive data exposure and secrets committed to source code.

Use HTTPS in deployed environments, secure headers, input validation, output encoding, least privilege, and rate limiting. Treat Firestore Security Rules as a critical security boundary and test them with the Firebase Emulator Suite.

### 7.4 Audit Logging

Record security-sensitive actions, including:
- Role and permission changes.
- Verification approvals/rejections.
- Account suspension/reactivation.
- Announcement publication and removal.
- Content moderation.
- Academic structure changes.
- Important administrative settings changes.

Audit records should include actor, action, target, timestamp, and relevant non-sensitive metadata. Never log passwords, authentication tokens, or secrets.

## 8. Bilingual User Experience

### 8.1 Required Languages

The MVP must support:
- English.
- Arabic.

Do not silently replace Arabic with French. French may be considered later only as an explicitly approved extension.

### 8.2 RTL and LTR

- Arabic pages must use right-to-left layout.
- English pages must use left-to-right layout.
- Direction must be applied consistently to navigation, forms, tables, icons where direction matters, dialogs, and content.
- Mixed Arabic/English text must remain readable.
- Store language-neutral data separately from translated UI strings.
- Academic names may have Arabic and English fields.

### 8.3 Localization

Use a consistent internationalization approach. Avoid hard-coded interface strings scattered throughout components. Persist the user's language preference. Provide a clear language switcher.

## 9. UI/UX and Visual Design

### 9.1 Design Direction

Create a modern, professional academic platform. The interface should feel trustworthy, calm, clear, and efficient rather than resembling a social-media feed.

Use:
- Consistent spacing and typography.
- Clear visual hierarchy.
- Accessible contrast.
- Responsive layouts.
- Reusable components.
- Meaningful loading, empty, success, and error states.
- Consistent form validation and feedback.
- A cohesive icon system.

### 9.2 Responsive Behavior

Support:
- Desktop.
- Tablet.
- Mobile.

The mobile experience must be fully usable, not merely a compressed desktop layout.

### 9.3 Accessibility

Aim for WCAG 2.1 AA practices where feasible:
- Keyboard navigation.
- Visible focus states.
- Semantic HTML.
- Accessible labels.
- Sufficient contrast.
- Screen-reader-friendly status messages.
- Do not rely on color alone to communicate status.

### 9.4 Main Application Areas

The design should include, as applicable:
- Public landing page.
- Registration and sign-in.
- Verification status and review screens.
- Student dashboard.
- Academic navigation.
- Module page.
- Question list and question detail.
- Ask-question flow.
- Official announcements board and detail.
- User profile and settings.
- Notifications or activity area if included in MVP implementation.
- Teacher workspace.
- Delegate verification workspace.
- Administrator dashboard.
- User management.
- Academic structure management.
- Reports and moderation queue.
- Audit log view.

Do not create inaccessible dead-end pages. Every visible navigation item must lead to a functional route or be clearly marked as not yet available during development.

## 10. Progressive Web App (PWA)

The application must be installable as a PWA.

Required:
- Web app manifest with appropriate name, icons, theme/background colors, and display settings.
- Service worker.
- Installability checks.
- Responsive app shell.
- Offline fallback page.
- Safe caching strategy.

Do not cache private authenticated API responses or sensitive academic data in a way that could expose one user's data to another. Clearly communicate that creating questions, voting, moderation, and other server mutations require a connection unless reliable offline synchronization is deliberately implemented and tested.

## 11. Notifications and Email

The project brief explicitly requires SMTP service for email verification. Implement a configurable email provider/SMTP integration using server-side secrets.

At minimum, support:
- Verification email.
- Verification result notification.
- Password recovery through Firebase Authentication where applicable.
- Optional in-app notifications for important events if included in the MVP.

Do not hard-code SMTP credentials. If credentials are not available during development, implement a clearly isolated provider interface and development-only test mode; do not pretend that real emails were sent.

## 12. Optional Extensions

These are secondary and must be implemented only after the core MVP is stable.

### 12.1 Similar-Question Suggestions (TF-IDF)

Suggest potentially related existing questions while a user writes a new question. Use a transparent, testable text-similarity method such as TF-IDF. Clearly label suggestions as similar questions, not answers.

### 12.2 Validated Resource Repository

Allow teachers to validate academic resources before they are marked as official/validated. Include uploader, module scope, resource metadata, validation status, and audit trail. File storage and file scanning must be designed securely before enabling uploads.

### 12.3 Usage Statistics Dashboard

Provide aggregate usage statistics such as question counts, answer counts, active users, module activity, and moderation metrics. Restrict access to authorized administrators and avoid exposing unnecessary personal data.

## 13. Startup Dimension and Business Deliverables

The project includes a startup dimension. Prepare the following as project deliverables, distinct from core application features:

1. Competitor analysis.
2. Market survey.
3. Business Model Canvas.
4. Startup pitch deck.

Research-based claims must be supported by sources. Do not invent survey results, competitor statistics, market size, revenue, or user adoption numbers. Clearly distinguish collected data, assumptions, and projections.

## 14. Technical Architecture

### 14.1 Primary Development Environment

Use Google AI Studio Build mode as the primary AI-assisted development environment. The agent should create and maintain the application codebase there, use the live preview and available verification capabilities, and use supported Google integrations for backend services and deployment.

Google AI Studio is the development environment, not a substitute for a real backend, database, authentication system, or security review.

### 14.2 Approved Technology Direction for the Pilot

The initial pilot is designed for approximately 3–5 invited users and must prioritize simplicity and a no-cost deployment path.

- Frontend: React + TypeScript + Vite.
- Styling: Tailwind CSS.
- Authentication: Firebase Authentication (email/password and email verification; no phone/SMS authentication).
- Database: Cloud Firestore (Native mode), using a documented NoSQL collection/document model.
- Hosting: Firebase Hosting for the static single-page application and PWA.
- Source control: GitHub.
- Continuous deployment: GitHub Actions integrated with Firebase Hosting; pull requests receive preview deployments and approved merges deploy to the live channel.
- Local testing: Firebase Local Emulator Suite, especially Firestore and Authentication where supported.

Do not make a separate backend server mandatory for this pilot. Do not use Firebase App Hosting, Cloud Functions, Cloud Run (not part of the approved pilot architecture), Cloud SQL (not part of the approved pilot architecture), paid extensions, or other services requiring billing unless a genuine requirement makes them necessary and the user explicitly approves the change. Never move privileged authorization logic into an untrusted browser merely to avoid billing. If a feature cannot be implemented safely under these constraints, document the precise blocker and request approval.

Keep the Firebase project on the Spark plan. Do not link a billing account or enable Blaze without explicit user approval. Exceeding a Spark quota can disable the affected service until its quota resets; free usage is not unlimited.

### 14.3 Architecture Principles

- Separate UI, business logic, data access, and infrastructure concerns.
- Use Firebase Authentication for identity and restrictive Firestore Security Rules for client-to-database access.
- Use trusted server-side Firebase Admin SDK operations only if an approved trusted runtime is provisioned.
- Validate all external input and allowed field changes.
- Keep secrets out of client code and source control.
- Use structured logging without sensitive data.
- Keep configuration environment-based.
- Design for a single-university pilot while allowing multiple universities through the data model.
- Avoid premature microservices and unnecessary backend infrastructure.

### 14.4 Suggested Logical Modules

- Authentication and identity.
- User profiles and roles.
- Verification workflow.
- Academic structure.
- Questions and answers.
- Voting and accepted answers.
- Search and filtering.
- Announcements.
- Reporting and moderation.
- Notifications/email.
- Administration and audit.
- Localization and PWA.

## 15. Firestore Data Design Requirements

The implementation must produce a documented Firestore collection/document model and a data-model diagram. Design around actual query/access patterns rather than translating relational tables literally.

### 15.1 Core Collections

At minimum, document collections for:
- `users` (document ID = Firebase UID; public profile fields only).
- `universities`, `faculties`, `departments`, `academicYears`, `semesters`, and `modules`, or a justified grouped academic-structure model.
- `verificationRequests` (restricted; sensitive identity information must not be public).
- `questions`.
- `answers` (top-level collection or question subcollection; choose one and justify it).
- `votes` (deterministic document IDs such as `{answerId}_{uid}` to prevent duplicate active votes).
- `announcements`.
- `reports`.
- `moderationActions`.
- `auditLogs`.
- `roleAssignments` or equivalent trusted role metadata.

### 15.2 Data Integrity and Query Design

- Use Firebase UID as the user profile document ID.
- Use deterministic vote IDs and transactions/batched writes where appropriate.
- Validate academic parent-child relationships in trusted logic and Security Rules where possible.
- Firestore does not provide relational foreign keys, SQL joins, or arbitrary full-text search.
- Avoid unbounded arrays and unbounded subcollections; define pagination for growing collections.
- Keep documents within Firestore size limits.
- Define composite indexes for common filters and sorting.
- Document denormalized fields and how updates remain consistent.
- Do not claim a client-side check is secure enforcement for privileged invariants.
- If an invariant requires trusted server-side execution, identify it as a blocker rather than weakening security.

### 15.3 Security Rules

Start with deny-by-default Firestore Security Rules. Rules must validate authentication, ownership, role, verification state, academic scope, allowed fields, and permitted state transitions. Never allow users to write their own privileged role, verification approval, moderation result, audit event, or administrator flag. Store sensitive verification data separately with strict access restrictions. Test both allowed and denied access with the Firebase Emulator Suite.

### 15.4 Search Limitations

Implement Firestore-supported indexed filtering, sorting, pagination, and simple normalized prefix search only where technically appropriate. Do not claim Firestore provides Firestore-style full-text search. Document Arabic and English search limitations. Do not add a third-party or paid search provider without explicit approval.

### 15.5 Data Privacy

Collect only information needed for the project. Student registration numbers are sensitive identifiers and must be protected, access-restricted, and never exposed in public profiles or search results. Define retention and deletion behavior with the university.

## 16. Application Operations and Data Access

Use Firebase SDK operations for normal authenticated client interactions, protected by Firestore Security Rules. Any privileged operation that cannot be safely performed from the client must be implemented in a trusted server environment only after the user approves the required infrastructure and any billing implications.

Document each important operation with:
- Required authentication state.
- Required role and academic scope.
- Firestore documents/collections read or written.
- Security Rule conditions.
- Validation requirements.
- Error behavior.
- Pagination and filtering rules where relevant.

## 17. Quality, Testing, and Reliability

### 17.1 Testing Levels

- Unit tests for business rules and validation.
- Integration tests for API/database behavior.
- Authorization tests for each role and scope.
- End-to-end tests for critical user journeys.
- Responsive UI checks.
- Arabic RTL and English LTR checks.
- PWA installability and offline fallback checks.
- Security-focused tests for access control, Firestore Rules access-control failures, XSS, and abuse limits.

### 17.2 Critical Test Scenarios

1. A user cannot access verified-only features before verification.
2. A user cannot elevate their own role.
3. A student cannot publish an official announcement.
4. A teacher cannot publish outside their assigned scope.
5. A delegate cannot review requests outside their authorized scope.
6. A user cannot edit another user's question or answer without moderation permission.
7. A user cannot create duplicate votes for the same answer.
8. A user cannot accept an answer on another user's question.
9. A user cannot read restricted content by changing an ID.
10. A suspended user cannot continue protected actions with an old token.
11. Arabic and English layouts render correctly.
12. Search respects academic scope and access rules.
13. PWA caching does not leak private data.
14. Email verification does not report success when delivery/verification has not occurred.

### 17.3 Operational Reliability

- Provide useful error messages without exposing internal details.
- Log server errors with correlation/request identifiers where practical.
- Include health checks suitable for deployment.
- Provide Firestore initialization, rules, and index deployment instructions.
- Provide a safe development seed process using clearly fictional sample data.
- Never mix seed/demo accounts with real production users.
- Document backup and restore expectations for the selected database tier.

## 18. Privacy, Governance, and University Control

The platform is intended to operate under university control. The project must document:
- Who administers the platform.
- Which roles can see each data category.
- How verification information is protected.
- How reports and moderation decisions are retained.
- How account suspension and appeals are handled, if defined by the university.
- How backups and deletion requests are managed.
- Which data is visible to other students, teachers, delegates, and administrators.

Do not claim legal compliance or university approval without evidence. Any institution-specific policy must be confirmed by the responsible university authority.

## 19. Implementation Roadmap

Build in the following order while maintaining one coherent application:

### Phase 0 — Project Foundation
- Inspect AI Studio project capabilities and choose compatible integrations.
- Establish the application structure and coding conventions.
- Configure environment variables and secrets.
- Configure Firebase Authentication, Firestore, Security Rules, indexes, and Firebase Hosting.
- Create base UI shell, routing, localization foundation, and error handling.

### Phase 1 — Identity and Access
- Firebase Authentication integration.
- Application user profiles.
- Roles and scoped permissions.
- Verification workflow and states.
- Protected routes and server-side authorization.

### Phase 2 — Academic Structure
- University/faculty/department/year/semester/module entities.
- Admin management screens.
- Academic scope assignment and validation.

### Phase 3 — Q&A Core
- Module pages.
- Question creation and editing.
- Answers.
- Voting.
- Accepted answer.
- Search and filters.

### Phase 4 — Announcements
- Teacher/admin publishing.
- Academic targeting.
- Announcement board and details.

### Phase 5 — Moderation and Administration
- Reporting.
- Moderation queue and actions.
- Suspension/reactivation.
- Audit logs.

### Phase 6 — UX Completion and PWA
- Full bilingual interface.
- RTL/LTR quality.
- Responsive polish.
- PWA manifest/service worker/offline fallback.
- Accessibility improvements.

### Phase 7 — Testing, Pilot, and Deployment
- Automated tests and security checks.
- Pilot configuration and fictional test data.
- Deployment to Firebase Hosting through GitHub Actions.
- Database backup/restore plan.
- Operational documentation.
- Final demonstration readiness.

### Phase 8 — Optional Extensions
- TF-IDF similar-question suggestions.
- Teacher-validated resource repository.
- Usage statistics dashboard.

The implementation agent should execute these phases continuously and autonomously where possible. It should not ask for approval after every phase. It must, however, stop and clearly request the user's action when a real external authorization, account selection, secret, billing decision, or institution-specific fact is required.

## 20. Acceptance Criteria

The pilot deployment must also satisfy these deployment criteria:
- Firebase project remains on the Spark plan unless the user explicitly approves a billing change.
- Firebase Hosting serves the deployed React/Vite application over HTTPS.
- GitHub Actions provides preview deployments for pull requests and a controlled live deployment after merge.
- The deployed pilot is tested with approximately 3–5 invited users.
- Firestore Security Rules and indexes are version-controlled and tested.
- Usage quotas and known Spark limitations are documented.

The MVP is considered functionally complete only when all of the following are demonstrated:

1. A user can register/sign in through the configured authentication flow.
2. Verification routes work according to the configured university policy.
3. Unverified and suspended users are restricted correctly.
4. The academic hierarchy can be configured and browsed.
5. Students can create questions in valid modules.
6. Eligible users can answer questions.
7. Voting works and duplicate votes are prevented.
8. Question authors can select an accepted answer.
9. Existing questions can be searched before posting.
10. Teachers and administrators can publish scoped official announcements.
11. Users can report content.
12. Authorized administrators can review reports and moderate content.
13. User suspension is enforced server-side.
14. Role and academic-scope permissions are tested.
15. The UI supports English and Arabic with correct LTR/RTL behavior.
16. The application is responsive on desktop, tablet, and mobile.
17. The PWA can be installed and provides a safe offline fallback.
18. Core data persists in Cloud Firestore.
19. Secrets are not exposed in client code or source control.
20. Critical user journeys and security rules have automated or documented tests.
21. The deployed MVP is accessible to a controlled pilot group.
22. Setup, architecture, database, deployment, and pilot instructions are documented.

## 21. Documentation Deliverables

The project repository should contain:
- README with setup and run instructions.
- Architecture overview.
- ERD and database schema documentation.
- API documentation.
- Role/permission matrix.
- Verification workflow documentation.
- Environment variable template without real secrets.
- Migration and seed instructions.
- Testing instructions and results.
- Deployment instructions.
- Known limitations and future work.
- Startup deliverables: competitor analysis, market survey, Business Model Canvas, and pitch deck.

## 22. Open Configuration Decisions

These decisions depend on the university and must remain configurable until confirmed:
- Official university email domains.
- Student registration number format and validation source.
- Whether delegates may validate students and their exact scope.
- Whether one or multiple universities are enabled in the pilot.
- Exact academic year/semester naming conventions.
- Official announcement visibility policy.
- Moderation policy and appeal process.
- Data retention and deletion policy.
- Email/SMTP provider and credentials.
- Cloud project, deployment region, and billing tier.
- Whether attachments are required in the MVP.

Do not fabricate these values. Use safe configuration placeholders and document the setup required.

## 23. Final Product Principle

CampusForum DZ must be a real, coherent, secure, bilingual academic platform—not a collection of disconnected screens. Every implemented feature must be connected to persistent data, protected by server-side authorization, validated, tested, and consistent with this specification.

When a requirement cannot yet be implemented because an external credential, policy, or decision is missing, document the blocker precisely and implement the surrounding architecture without pretending the feature is operational.
