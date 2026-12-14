# VEXTON BUILDER Security Specification

## 1. Data Invariants
1. Every project in `/users/{userId}/projects/{projectId}` must have `ownerId == userId == request.auth.uid` and a verified email (`request.auth.token.email_verified == true`).
2. Every version snapshot in `/users/{userId}/projects/{projectId}/versions/{versionId}` must reference an existing parent project owned by `request.auth.uid`.
3. No user can read, list, create, update, or delete another user's profile, projects, or versions.
4. All string fields, document IDs, and arrays are strictly size-bounded (`files <= 30`, `messages <= 50`).
5. `createdAt` and `updatedAt` timestamps must match server `request.time`; `id`, `ownerId`, and `createdAt` are immutable on update.

## 2. Adversarial Payloads ("Dirty Dozen")
1. Cross-user read on `/users/other_uid/projects/proj_1` -> `PERMISSION_DENIED`
2. Cross-user list on `/users/other_uid/projects` -> `PERMISSION_DENIED`
3. Spoofed `ownerId` on create (`ownerId: "victim_uid"`) -> `PERMISSION_DENIED`
4. Shadow field injection (`{ ...validProject, isAdmin: true }`) -> `PERMISSION_DENIED`
5. Oversized `id` (`"a".repeat(200)`) -> `PERMISSION_DENIED`
6. Invalid ID characters (`"proj/../evil"`) -> `PERMISSION_DENIED`
7. Client-forged `createdAt` timestamp != `request.time` -> `PERMISSION_DENIED`
8. Mutating `ownerId` on update -> `PERMISSION_DENIED`
9. Empty `files` array (`files: []`) -> `PERMISSION_DENIED`
10. Unverified email auth (`email_verified: false`) -> `PERMISSION_DENIED`
11. Orphaned version snapshot under non-existent parent project -> `PERMISSION_DENIED`
12. Mutating an immutable version snapshot -> `PERMISSION_DENIED`
