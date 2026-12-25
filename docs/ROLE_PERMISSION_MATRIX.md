# Role & Permission Matrix

All permissions below are enforced in `firestore.rules`. UI hiding is strictly convenience only.

| Action | Unverified Student | Verified Student | Scoped Delegate | Assigned Teacher | Admin | Suspended User |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| Browse active academic catalog | Yes | Yes | Yes | Yes | Yes | Yes |
| Submit verification request | Yes | — | — | — | — | No |
| Read/search published Q&A | No | Yes | Yes | Yes | Yes | No |
| Create question / answer | No | Yes | Yes | Yes | Yes | No |
| Edit/soft-delete own question/answer | No | Yes | Yes | Yes | Yes | No |
| Upvote answer (max 1 per answer) | No | Yes | Yes | Yes | Yes | No |
| Select accepted answer (own question) | No | Yes | Yes | Yes | Yes | No |
| Publish official announcement | No | No | No | Yes (assigned module) | Yes | No |
| Submit content/account report | No | Yes | Yes | Yes | Yes | No |
| Review student verification | No | No | Yes (scoped, non-self, if enabled) | No | Yes | No |
| Moderate content / suspend accounts | No | No | No | No | Yes | No |
| Manage academic structure & settings | No | No | No | No | Yes | No |
| Read other user's PII (`userPrivate`) | No | No | No | No | Yes | No |
| Read `auditLogs` / `moderationActions` | No | No | No | No | Yes | No |
