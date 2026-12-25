# CampusForum DZ — Firestore Data Model Diagram (Mermaid)

```mermaid
erDiagram
    UNIVERSITY ||--o{ FACULTY : contains
    FACULTY ||--o{ DEPARTMENT : contains
    DEPARTMENT ||--o{ ACADEMIC_YEAR : contains
    ACADEMIC_YEAR ||--o{ SEMESTER : contains
    SEMESTER ||--o{ MODULE : contains

    USER ||--|| USER_PRIVATE : isolates_pii
    USER ||--o{ ROLE_ASSIGNMENT : holds
    USER ||--o{ VERIFICATION_REQUEST : submits
    USER ||--o{ QUESTION : authors
    USER ||--o{ ANSWER : authors
    USER ||--o{ VOTE : casts
    USER ||--o{ REPORT : submits
    USER ||--o{ ANNOUNCEMENT : publishes_if_staff

    MODULE ||--o{ QUESTION : scopes
    MODULE ||--o{ ANNOUNCEMENT : targets
    QUESTION ||--o{ ANSWER : receives
    QUESTION ||--o| ANSWER : acceptedAnswerId
    ANSWER ||--o{ VOTE : counted_by

    USER ||--o{ MODERATION_ACTION : performs_if_admin
    USER ||--o{ AUDIT_LOG : records
```
