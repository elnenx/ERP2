# Security Specification — Difaf Al-Khaleej ERP

## 1. Data Invariants
- All business records (`customers`, `reservations`, `receipts`, `journalEntries`, `activityLogs`) belong to an authenticated, email-verified user (`ownerId == request.auth.uid`) or the bootstrapped admin (`elnenxli1@gmail.com` with `email_verified == true`).
- Document IDs strictly conform to `^[a-zA-Z0-9_\-]+$` with length <= 128.
- Server timestamps (`request.time`) are required for `createdAt` on create and `updatedAt` on update; `createdAt` and `ownerId` are immutable after creation.
- Terminal states (`reversed` receipts, `posted` journal entries, `converted`/`cancelled` reservations) are locked against non-admin modification.
- `activityLogs` are append-only (no client update or delete by non-admins).
- `users/{userId}` restricts PII/profile read and write strictly to the matching user or admin.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Shadow Field Injection on Customer Create**: `{ id: "cus-9999", ownerId: "<uid>", ..., isAdmin: true }` -> Blocked by `hasOnly(...)`.
2. **Identity Spoofing**: Creating a customer with `ownerId: "victim-uid"` while signed in as attacker -> Blocked by `data.ownerId == request.auth.uid`.
3. **Unverified Email Write**: Authenticated user with `email_verified: false` writing a receipt -> Blocked by `isVerified()`.
4. **Admin Email Spoof without Verification**: `email == "elnenxli1@gmail.com"` with `email_verified: false` -> Blocked by `isAdmin()` requiring `email_verified == true`.
5. **PII Cross-User Read**: User A attempting `get` on `/users/<userB>` -> Blocked by `request.auth.uid == userId`.
6. **Unscoped List Query**: Listing `/customers` without `where('ownerId', '==', uid)` -> Blocked by `resource.data.ownerId == request.auth.uid`.
7. **ID Poisoning**: Creating `/customers/<150-char-junk>` -> Blocked by `isValidId(customerId)`.
8. **Value Poisoning on Update**: Updating customer `stage` to `"superadmin"` or 500-char string -> Blocked by `isValidCustomer(incoming())`.
9. **Immutable Owner Tampering**: Updating `ownerId` or `createdAt` on an existing receipt -> Blocked by `affectedKeys().hasOnly(...)` and immutability check.
10. **Terminal State Mutation**: Modifying a `posted` journal entry as non-admin -> Blocked by `existing().status != 'posted'`.
11. **Timestamp Forgery**: Setting `createdAt` to a backdated client timestamp -> Blocked by `incoming().createdAt == request.time`.
12. **Audit Log Deletion**: Non-admin attempting `delete` on `/activityLogs/{logId}` -> Blocked by `allow delete: if isAdmin()`.
