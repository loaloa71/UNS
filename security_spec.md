# Security Specification — UNS Study Rooms, Friends & Chat

## 1. Data Invariants
1. **No PII in Public Profiles**: `studentProfiles/{uid}` and `studyIdDirectory/{code}` contain only `displayName`, `studyId`, and non-PII `statusText`. Emails/phones are never stored.
2. **No Scraping / Blanket List**: Neither `studentProfiles`, `studyIdDirectory`, nor `studyRooms` allow `list` queries. Lookup happens strictly by exact document ID (`uid`, `UNS-XXXX`, `roomCode`).
3. **Owner-Only Social Graph**: Only `uid == request.auth.uid` can read/write `studentProfiles/{uid}/following/*` and read/delete `studentProfiles/{uid}/invites/*`.
4. **Master Gate on Chat**: Reading or writing `studyRooms/{roomCode}/messages/*` requires verified membership document `studyRooms/{roomCode}/members/{request.auth.uid}` and existing parent room `studyRooms/{roomCode}`.
5. **Immutable Identity & Server Time**: `uid`, `hostUid`, `fromUid`, `senderUid`, and `createdAt` cannot be spoofed or modified on update. Timestamps must match `request.time`.
6. **Terminal State Locking**: Once a `studyRoom` reaches `phase: 'ended'`, no further updates are permitted.

## 2. Dirty Dozen Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Spoofed profile owner**: Create `studentProfiles/victim` with `{ uid: "attacker" }`.
2. **Ghost field on profile**: Create `studentProfiles/me` with extra field `{ isAdmin: true }`.
3. **Scrape all profiles**: `list` query on `studentProfiles`.
4. **Scrape all directory codes**: `list` query on `studyIdDirectory`.
5. **Follow on someone else's behalf**: Create `studentProfiles/victim/following/target`.
6. **Spoofed invite sender**: Create `studentProfiles/target/invites/inv1` with `fromUid: "someoneElse"`.
7. **Pre-accepted invite**: Create invite with `status: "accepted"`.
8. **Non-host room takeover**: Update `studyRooms/ABC123` `phase` as non-host.
9. **Update ended room**: Update `studyRooms/ABC123` when `existing.phase == 'ended'`.
10. **Non-member reads chat**: `list` query on `studyRooms/ABC123/messages` without member doc.
11. **Oversized chat message**: Create message with `text` > 500 chars.
12. **Client-forged timestamp**: Create message with `createdAt` != `request.time`.
