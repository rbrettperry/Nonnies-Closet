# Security Specification — Nonnie's Closet

## 1. Data Invariants
1. **Identity Integrity**: Every document in `/items/{itemId}` must have `ownerId == request.auth.uid` on creation, and `ownerId` and `createdAt` are immutable across all subsequent updates.
2. **Estate vs. Personal Space Separation**: Only verified estate admins (`isAdmin()`) may create items with `spaceType == 'estate'`. Regular authenticated family members may only create items with `spaceType == 'personal'`.
3. **Atomic Claim Mutual Exclusion**: An item can only be claimed when `existing().status == 'available'`, transitioning atomically to `status == 'claimed'` with `claimedByUid == request.auth.uid` and `claimedAt == request.time`. A claimed item cannot be claimed by a second user.
4. **Claim Release Authorization**: A claimed item can only be released back to `'available'` by the claimant (`existing().claimedByUid == request.auth.uid`), the item's owner (`existing().ownerId == request.auth.uid`), or an admin (`isAdmin()`).
5. **PII Isolation**: Email addresses are strictly isolated inside `/usersPrivate/{userId}` and are never stored on `/items` or `/memberProfiles`. Only the document owner (`request.auth.uid == userId`) or an admin can read `/usersPrivate/{userId}`.
6. **Verified Auth & Strict Keys**: Every write requires `request.auth != null` and `request.auth.token.email_verified == true`. Every create requires exact key allowlisting (`hasAll` + `hasOnly`), and every update uses action-specific `affectedKeys().hasOnly(...)` combined with `isValidItem(incoming())`.
7. **Query-Layer Security**: `allow list` on `/items` explicitly restricts reads to `resource.data.status == 'available' || resource.data.ownerId == request.auth.uid || resource.data.claimedByUid == request.auth.uid || isAdmin()`.
8. **Subcollection Photo Master Gate & Batch Atomicity**: Photos in `/items/{itemId}/photos/{photoId}` validate parent item existence and ownership via `existsAfter` / `getAfter` during writes, bound `order` to `0..7`, mirror parent visibility (`family` vs `owner_only`), and enforce `allow list` without `get()` lookups.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Create**: Creating an item or photo with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Spoof**: Creating or claiming an item with `email_verified: false` (even with admin email) -> `PERMISSION_DENIED`.
3. **Shadow Ghost Field Injection**: Creating an item or photo containing an extra field `isAdminVerified: true` -> `PERMISSION_DENIED` (`hasOnly` check).
4. **Owner Spoofing on Create**: Creating an item with `ownerId: 'victim_uid'` while signed in as `'attacker_uid'` -> `PERMISSION_DENIED`.
5. **Unauthorized Estate Upload**: Non-admin creating an item with `spaceType: 'estate'` -> `PERMISSION_DENIED`.
6. **Double-Claim Race / Hijack**: User B attempting to claim an item whose `existing().status == 'claimed'` -> `PERMISSION_DENIED`.
7. **Forged Claimer UID**: User A attempting to claim an available item with `claimedByUid: 'user_B'` -> `PERMISSION_DENIED`.
8. **Client-Forged Timestamp**: Creating or claiming an item or photo with `createdAt` or `claimedAt` set to a past date instead of `request.time` -> `PERMISSION_DENIED`.
9. **Unauthorized Release of Claim**: User C (neither claimant, item owner, nor admin) attempting to release User B's claim -> `PERMISSION_DENIED`.
10. **ID Poisoning**: Creating or reading `/items/invalid$id!with*badchars` or a >128 char ID -> `PERMISSION_DENIED`.
11. **Value Poisoning / Oversized Payload**: Updating `title` to a 500-character string, `imageUrl` to >300,000 chars, or photo `order` outside `0..7` -> `PERMISSION_DENIED`.
12. **PII Scraping**: Non-admin User A attempting `get` or `list` on `/usersPrivate/user_B` -> `PERMISSION_DENIED`.

