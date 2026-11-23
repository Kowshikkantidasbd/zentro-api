# Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **Identity Ownership**: A `/users/{userId}` document may only be created by the verified authenticated user whose `request.auth.uid == userId`, with `uid == request.auth.uid` and `email == request.auth.token.email`.
2. **Zero Privilege Escalation**: Newly created `/users/{userId}` documents MUST have `role == 'user'`. Users can NEVER modify their `role`, `uid`, `email`, `provider`, or `createdAt` fields, nor write to `/admins/{adminId}`.
3. **PII Isolation**: Because `/users/{userId}` stores verified `email` (PII), `get` is restricted strictly to the document owner (`isOwner(userId)`) or a verified administrator (`isAdmin()`). `list` is restricted strictly to verified administrators.
4. **Verified Identity & Strict Timestamps**: All writes require `request.auth.token.email_verified == true`, strict `hasAll`/`hasOnly` keys, `.size()` bounds on every string, regex-validated document IDs (`^[a-zA-Z0-9_\-]+$`), and server timestamps (`request.time`).
5. **Default-Deny Catch-All**: Any collection or path not explicitly matched is denied for both read and write.

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Attack Vector | Target Path / Op | Malicious Payload / Auth Context | Expected |
|---|---|---|---|---|
| 1 | Unauthenticated Read | `GET /users/user_1` | `auth: null` | `PERMISSION_DENIED` |
| 2 | Cross-User PII Leak | `GET /users/victim_uid` | `auth: { uid: 'attacker', email_verified: true }` | `PERMISSION_DENIED` |
| 3 | Blanket List Scraping | `LIST /users` | `auth: { uid: 'attacker', email_verified: true }` | `PERMISSION_DENIED` |
| 4 | Self-Assigned Admin Role | `CREATE /users/attacker` | `{ uid: 'attacker', name: 'Bad', email: 'a@b.com', avatar: '', provider: 'google', role: 'admin', createdAt: now, updatedAt: now }` | `PERMISSION_DENIED` |
| 5 | Shadow / Ghost Field Injection | `CREATE /users/u1` | Valid create payload + `isVerified: true` | `PERMISSION_DENIED` |
| 6 | Identity Spoofing (`uid` mismatch) | `CREATE /users/u1` | `{ uid: 'victim_uid', ... }` as `u1` | `PERMISSION_DENIED` |
| 7 | Email Spoofing (`email_verified: false`) | `GET /users/victim_uid` | `auth: { uid: 'x', email: 'kowshikkantidas@gmail.com', email_verified: false }` | `PERMISSION_DENIED` |
| 8 | Role Escalation on Update | `UPDATE /users/u1` | `{ role: 'admin', updatedAt: now }` as `u1` | `PERMISSION_DENIED` |
| 9 | Immutable `createdAt` Tampering | `UPDATE /users/u1` | `{ name: 'New', createdAt: forgedTime, updatedAt: now }` as `u1` | `PERMISSION_DENIED` |
| 10 | Value Poisoning (Oversized String) | `UPDATE /users/u1` | `{ name: 'A'.repeat(500), updatedAt: now }` as `u1` | `PERMISSION_DENIED` |
| 11 | ID Poisoning (Invalid Doc ID) | `CREATE /users/bad$id!@#` | Valid user fields under illegal ID | `PERMISSION_DENIED` |
| 12 | Admin Registry Forgery | `CREATE /admins/attacker` | `{ email: 'attacker@evil.com', grantedAt: now }` as `attacker` | `PERMISSION_DENIED` |
