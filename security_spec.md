# Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every path not explicitly matched is denied (`allow read, write: if false`).
2. **Verified Admin & Identity**:
   - No client token claim (`request.auth.token.role`) is ever trusted.
   - Admin access requires `request.auth != null && request.auth.token.email_verified == true` AND either a verified runtime/network admin email or an existing `/admins/$(request.auth.uid)` record.
3. **Path Variable & Payload Integrity**:
   - Every single-doc `get`, `create`, `update`, `delete` validates `isValidId(docId)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
   - Every string field enforces `.size() <= MAX` and every array enforces `.size() <= MAX`.
4. **PII Isolation**:
   - `/users/{userId}` and `/managers/{managerId}` contain emails, phone numbers, addresses, and credentials; reads (`get` and `list`) are strictly restricted to `isAdmin()` or the authenticated owner (`resource.data.firebaseUid == request.auth.uid`), never blanket `isSignedIn()`.
5. **Terminal State & Privilege Escalation Guard**:
   - Non-admins cannot create or mutate `users`, `managers`, `offers`, `smartlinks`, `platformSettings`, `admins`, `auditLogs`, `ledger`, or `invoices`, nor escalate `role`, `status`, or `balance`.
   - `createdAt` is immutable (`incoming().createdAt == existing().createdAt`) and enforced via `request.time`; `updatedAt` must equal `request.time`.
6. **Atomic Parent Verification**:
   - `/conversations/{conversationId}/messages/{messageId}` requires the parent `/conversations/$(conversationId)` to exist and include the caller (or caller is `isAdmin()`).

## 2. The "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Write**: Unauthenticated client creates `/offers/off_1` with `{ id: "off_1", name: "Test" }`.
2. **Unverified Email Admin Spoof**: Authenticated user with `email: "onlineinkam048@gmail.com"`, `email_verified: false` writes `/platformSettings/main`.
3. **PII Cross-User Read**: Non-admin authenticated user (`uid: "pub_1"`) runs `get /users/user_admin` or `list /users`.
4. **Self-Privilege Escalation**: Non-admin user (`uid: "pub_1"`) writes `/admins/pub_1` with `{ uid: "pub_1", role: "super_admin" }`.
5. **Ghost / Shadow Field Injection**: Admin (or owner) updates `/offers/off_1` including an undeclared field `{ isVerifiedHack: true }`.
6. **ID Poisoning (Path Traversal / Oversized ID)**: Attempt to create `/offers/invalid$id!with@spaces_over_128_chars...`.
7. **Timestamp Forgery**: Client creates `/offers/off_2` passing a manual string/old Date instead of `request.time` for `createdAt` or `updatedAt`.
8. **Immutable `createdAt` Tampering**: Update on `/offers/off_1` modifying `createdAt`.
9. **Terminal Status Hijack**: Non-admin user attempts to update `/payments/pay_1` from `paid` back to `pending` or change `amount`.
10. **Oversized String / Denial-of-Wallet Payload**: Create `/offers/off_3` with a 500KB `name` or `description` exceeding `maxLength`.
11. **Unbounded Array Injection**: Create `/offers/off_4` with `countries` array containing 250 items (exceeds `size() <= 100`).
12. **Orphaned Subcollection Message**: Create `/conversations/missing_conv/messages/msg_1` when parent `/conversations/missing_conv` does not exist.
