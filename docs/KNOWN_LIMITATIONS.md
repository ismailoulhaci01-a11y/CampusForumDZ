# Known Limitations & Open Configuration Decisions

## Spark (No-Cost) Architecture Trade-Offs
1. **Client-side `answerCount` delta**: Without Cloud Functions (Blaze), `questions.answerCount` is incremented/decremented inside a client `runTransaction` constrained by rules to `±1`. A malicious client calling Firestore directly could theoretically drift `answerCount` without changing an answer doc. Votes do **not** have this limitation (`getAfter()`/`existsAfter()` enforces exact 1:1 atomicity).
2. **No custom SMTP relay**: Sending institutional decision emails requires server-side SMTP secrets unavailable in a static browser SPA. Firebase Authentication handles standard verification and password reset emails; custom notifications appear in-app.
3. **Firestore Search**: Firestore lacks native full-text stemming/fuzzy search. Search uses normalized Arabic/English `searchTokens` (`array-contains`), module filters, and a transparent client-side TF-IDF ranker for similar-question suggestions.
4. **No SIS / Student Registry API**: Student registration numbers are validated manually by admins or scoped delegates (with optional regex format check) until an official university integration contract exists.
5. **No file uploads / attachments**: Excluded from the Spark pilot to avoid Cloud Storage billing/scanning complexity.

## Open Institution-Specific Decisions (Must Be Confirmed Before Public Launch)
- Official university email domain(s).
- Student registration number format and authoritative validation source.
- Whether class delegates are authorized to verify students and at what scope.
- Single-university vs multi-university tenancy policy.
- Academic year/semester naming conventions.
- Data retention, deletion, and appeal policies.
- Approved cloud region and long-term billing/hosting plan.
