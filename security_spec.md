# Security Specification — Sone Plays Firestore Rules

## 1. Data Invariants
1. **Default Deny**: All unmatched Firestore paths deny all reads and writes.
2. **Verified Identity**: Every authenticated read/write requires `request.auth != null` and `request.auth.token.email_verified == true`.
3. **Owner Isolation**: Users can only read, list, create, update, or delete documents under `/users/{userId}` where `userId == request.auth.uid`.
4. **Split PII**: Account email addresses are stored exclusively inside `/users/{userId}/private/info` and never in `/users/{userId}`, `/savedAccounts`, or `/cloudSaves`.
5. **Master Gate**: Subcollections (`private`, `savedAccounts`, `cloudSaves`) verify that the parent `/users/{userId}` document exists and belongs to `request.auth.uid`.
6. **Strict Schema & No Shadow Fields**: Every `create` requires `keys().hasAll([...]) && keys().hasOnly([...])`; every `update` requires `isValid[Entity](incoming())` and `affectedKeys().hasOnly([...])`.
7. **Immutable Fields**: `ownerId`, `accountId`, and `createdAt` can never be changed on update.
8. **Temporal Integrity**: `createdAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on create and update.
9. **Path Hardening**: All single-document operations validate IDs with `^[a-zA-Z0-9_\\-]+$` and length `<= 128`.
10. **No Credentials in Firestore**: Passwords and OAuth tokens are never stored in any Firestore document.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated read** of `/users/userA`.
2. **Cross-user read** of `/users/userA/private/info` by `userB`.
3. **Unverified email write** creating `/users/userA` with `email_verified: false`.
4. **Identity spoofing**: `userB` creating `/users/userA` with `ownerId: "userA"`.
5. **Shadow / ghost field on create**: `/users/userA` containing `isAdmin: true`.
6. **Shadow / ghost field on update**: updating `/users/userA` with extra key `role: "admin"`.
7. **Password injection**: creating `/users/userA/savedAccounts/acc_1` with `password: "secret"`.
8. **Path ID poisoning**: creating `/users/userA/cloudSaves/bad$id!@#` with invalid characters.
9. **Oversized string poisoning**: setting `gamerTag` longer than 64 characters or `note` longer than 240 characters.
10. **Negative economy poisoning**: setting `cashBalance: -50` or `level: 0`.
11. **Client timestamp forgery**: setting `createdAt` or `updatedAt` to a client timestamp instead of `request.time`.
12. **Blanket list query**: listing `/users/userA/cloudSaves` as `userB` or without matching `ownerId`.
