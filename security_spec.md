# Security Specification — Anime Krillion Accounts

## 1. Data Invariants
1. **Default-Deny Baseline:** Every Firestore path is denied by default unless explicitly permitted.
2. **Owner-Only PII Isolation:** `/users/{userId}` stores email and profile metadata and is strictly readable only by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`).
3. **No Cross-User Scraping:** `allow list` is disabled on `/users` and `/users/{userId}/entitlements`; on `/users/{userId}/runs`, `allow list` requires `isSignedIn() && request.auth.uid == userId && resource.data.ownerId == request.auth.uid`.
4. **Tamper-Proof Entitlements:** `/users/{userId}/entitlements/{entitlementId}` is strictly read-only to client SDKs (`create`, `update`, `delete` always denied). Players can never grant themselves paid tiers or features.
5. **Immutable Run History:** Once written, `/users/{userId}/runs/{runId}` documents cannot be modified or deleted by clients.
6. **Atomic Stats Sync:** Creating a run record in `/users/{userId}/runs/{runId}` requires that `/users/{userId}` exists and that its `totalRuns` is incremented by exactly `1` in the same batch (`getAfter`).
7. **Strict Validation Blueprints:** Every create/update validates required and allowed keys, exact types, numeric ranges, string lengths, ID regex (`^[a-zA-Z0-9_\-]+$`), and `request.time` server timestamps.
8. **Zero Shadow Fields & Zero Privilege Escalation:** Unknown fields (such as `isAdmin`, `role`, `isPro`, `tier`) are rejected on `/users/{userId}` and `/users/{userId}/runs/{runId}`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Self-Granted Paid Tier:** Client writes `{ ownerId: uid, tier: "pro", features: ["all"], updatedAt: now }` to `/users/{uid}/entitlements/status`.
2. **Shadow Field Injection on Profile:** Client creates `/users/{uid}` with extra field `isPaid: true` or `role: "admin"`.
3. **Identity Spoofing on Create:** User A tries to create `/users/{userB}` or sets `ownerId: userB` inside `/users/{userA}`.
4. **Unverified Email Write:** Authenticated user with `email_verified: false` tries to create or update `/users/{uid}`.
5. **PII Read Leak:** User A calls `get` on `/users/{userB}` or `list` on `/users`.
6. **Cross-User Run List:** User A queries `/users/{userB}/runs` or queries without `ownerId == userA`.
7. **Fake Initial Stats:** Client creates `/users/{uid}` with `bestScore: 560, totalRuns: 99`.
8. **Run Score / Distance Mismatch:** Client writes a run with `distance: 5600, score: 999` or `distance: 99999` or `promptsCompleted: 2`.
9. **Orphaned / Non-Atomic Run:** Client writes a run doc without incrementing `/users/{uid}.totalRuns` by `1` in the same batch.
10. **Immutable Field Tampering:** Client updates `createdAt` or `ownerId` on `/users/{uid}`, or updates/deletes an existing `/users/{uid}/runs/{runId}`.
11. **Value Poisoning (Type/Size):** Client updates `/users/{uid}.displayName` to a 500-char string or a boolean, or injects a 200-char invalid `runId` containing spaces/slashes.
12. **Client-Spoofed Timestamp:** Client writes a backdated `createdAt` or `updatedAt` instead of `request.time`.
