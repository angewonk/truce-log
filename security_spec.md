# TruceLog Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Owner-Only PII**: A `UserProfile` (`/users/{userId}`) holds the user's email and can only be read, created, or updated by `request.auth.uid == userId` with a verified email token.
2. **Closed Room Membership**: A `Room` (`/rooms/{roomId}`) stores a strictly bounded `memberUids` list (`1 <= size <= 4`). Only listed members may read the room or any subcollection under it.
3. **Invite-Gated Joining**: A non-member may only join a room via an atomic batch that simultaneously updates a `pending` `Invite` matching their verified email (`request.auth.token.email.lower()`) to `accepted`, adds only their own UID to `memberUids`, and creates their `/rooms/{roomId}/members/{uid}` document.
4. **Master Gate on Subcollections**: Every read/write inside `/rooms/{roomId}/members`, `/rooms/{roomId}/incidents`, and `/rooms/{roomId}/reactions` checks current membership on the parent room document.
5. **Terminal State Locking**: Once an `Incident` reaches `status == 'settled'` or an `Invite` leaves `status == 'pending'`, no further updates are allowed.
6. **Temporal & Identity Integrity**: All `createdAt` and `updatedAt` fields must equal `request.time`. All author/actor UID fields (`uid`, `ownerId`, `reportedByUid`, `defenseByUid`, `settledByUid`, `inviterUid`, `inviteeUid`) must match `request.auth.uid` and immutable fields cannot change.
7. **PII-Isolated Invites**: An `Invite` (`/invites/{inviteId}`) contains `inviteeEmail` and is only readable by `inviterUid` or a user whose verified email matches `inviteeEmail`.

## 2. The "Dirty Dozen" Attack Payloads
1. **PII Snooping** (`GET /users/otherUid`): Authenticated non-owner reads another user's email profile. Expected: `PERMISSION_DENIED`.
2. **Identity Spoofing on Incident** (`CREATE /rooms/r1/incidents/i1` with `reportedByUid: "partnerUid"`): Expected: `PERMISSION_DENIED`.
3. **Shadow Field Injection** (`CREATE /rooms/r1/incidents/i1` with extra `isAdmin: true`): Expected: `PERMISSION_DENIED`.
4. **Uninvited Room Crash** (`UPDATE /rooms/r1` adding self to `memberUids` without valid pending `Invite`): Expected: `PERMISSION_DENIED`.
5. **Email Spoof on Invite Read** (`GET /invites/inv1` where `token.email` matches but `email_verified: false`): Expected: `PERMISSION_DENIED`.
6. **Backdated Timestamp** (`CREATE /rooms/r1/incidents/i1` with client-supplied `createdAt` != `request.time`): Expected: `PERMISSION_DENIED`.
7. **Settled Case Tampering** (`UPDATE /rooms/r1/incidents/settled1` attempting to edit `title` or reopen `status`): Expected: `PERMISSION_DENIED`.
8. **Value Poisoning on Whitelisted Key** (`UPDATE /rooms/r1/incidents/i1` setting `defenseNote` to 2000-char string): Expected: `PERMISSION_DENIED`.
9. **ID Poisoning** (`CREATE /rooms/bad..id!!/incidents/x`): Expected: `PERMISSION_DENIED`.
10. **Blanket Room Listing** (`LIST /rooms` without `where('memberUids', 'array-contains', uid)`): Expected: `PERMISSION_DENIED`.
11. **Invite Reuse** (`UPDATE /invites/acceptedInv` trying to flip `status` back to `pending`): Expected: `PERMISSION_DENIED`.
12. **Unbounded Room Members** (`UPDATE /rooms/r1` attempting to push a 5th UID into `memberUids`): Expected: `PERMISSION_DENIED`.
