# FinWise AI — Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}` and its subcollections (`expenses`, `simulations`) is readable and writable exclusively by the authenticated, email-verified user whose `request.auth.uid == userId`.
2. **Identity Integrity**: Every user profile document must carry `uid == request.auth.uid`, and every subcollection document (`expenses`, `simulations`) must carry `ownerId == request.auth.uid`.
3. **Parent Gate Sync**: Subcollection `create`, `update`, and `delete` operations verify that the parent `/users/{userId}` profile exists via `exists(/databases/$(database)/documents/users/$(userId))`.
4. **Immutable Ownership & Timestamps**: `uid`, `ownerId`, and `createdAt` cannot be modified after creation. All `createdAt` and `updatedAt` timestamps must equal `request.time`.
5. **Bounded Types & Keys**: Strict `keys().hasAll(...) && keys().hasOnly(...)` on creation, `affectedKeys().hasOnly(...)` on updates, and explicit `.size()` and numeric bounds on every field.

## 2. Dirty Dozen Attack Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read on `/users/userA`.
2. Cross-user read on `/users/userA` while signed in as `userB`.
3. Cross-user list on `/users/userA/expenses` while signed in as `userB`.
4. Unverified email write (`email_verified: false`) on `/users/userA`.
5. Identity spoofing on create: `/users/userA` with `uid: "userB"`.
6. Shadow/ghost field injection on create: `/users/userA` with extra `isAdmin: true`.
7. Client-forged timestamp on create: `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
8. Resource poisoning on path ID: `/users/userA/expenses/<150-char-invalid-id!@#>`.
9. Immutable field tampering on update: changing `createdAt` or `uid` on `/users/userA`.
10. Invalid numeric range on expense create: `amount: -500`.
11. Unbounded title string (>100 chars) on `/users/userA/expenses/exp1`.
12. Orphaned subcollection write before `/users/userA` exists (or spoofed `ownerId`).
