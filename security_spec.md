# Security Specification — ALGERIA SPORTS Firestore Rules

## 1. Data Invariants
1. **Votes (`/matches/{matchId}/votes/{userId}`)**:
   - Every vote document ID (`userId`) must match `request.auth.uid` of a verified Google user.
   - `choice` is bounded to `'home' | 'draw' | 'away'`, `updatedAt == request.time`, zero PII.
2. **Comments (`/matches/{matchId}/comments/{commentId}`)**:
   - Verified users can create (`authorId == request.auth.uid`, `authorName` 1..40, `text` 1..280, `teamTag` enum).
   - Updates denied; deletion allowed only for author or verified admin (`isAdmin()`).
3. **Admins (`/admins/{uid}`)**:
   - Only the permanent verified owner (`mohamedre17mm@gmail.com`) can list, create, or delete secondary moderator docs.
   - A user may only `get` their own doc to check moderator status. Updates denied.
4. **Exclusive Posts (`/exclusivePosts/{postId}`)**:
   - Public read; create/update/delete strictly restricted to verified `isAdmin()`.
   - `imageUrl` must be `''` or start with `https://` (`<= 500` chars). `authorId` and `createdAt` immutable on update.
5. **Breaking Banner (`/settings/breakingBanner`)**:
   - Public `get` only (`list` denied); create/update strictly `isAdmin()`, `text <= 200`, `updatedAt == request.time`.
6. **Contest Picks (`/contestPicks/{pickId}`)**:
   - Public read (zero PII, display name only) so leaderboard scoring is computed transparently on verified finished matches without client-writable `points`.
   - Deterministic ID `{userId}_{matchId}`; `predHome`/`predAway` strictly integers `0..20`; `matchDate` matches `YYYY-MM-DD`; no shadow fields.
7. **User Profiles (`/userProfiles/{uid}`)**:
   - Public read (display name and favorite club only, zero PII or forged roles/badges).
   - Create/update strictly by owner (`uid == request.auth.uid`, verified user). Delete allowed for owner or admin.
8. **Comment Reports (`/commentReports/{reportId}`)**:
   - Verified users can create (`reporterId == request.auth.uid`, bounded `reason` enum, `createdAt == request.time`).
   - `get`/`list`/`delete` strictly restricted to verified `isAdmin()`. Updates denied.
9. **Highlights (`/highlights/{highlightId}`)**:
   - Public read; create/update/delete strictly `isAdmin()`. `youtubeId` validated strictly as 11 safe URL chars (`^[a-zA-Z0-9_-]{11}$`).
10. **Match of the Day (`/settings/matchOfTheDay`)**:
    - Public `get` only (`list`/`delete` denied); create/update strictly `isAdmin()`, bounded `title <= 120`, `note <= 200`, `matchId` matches `^$|^[a-zA-Z0-9_\-:.]+$`, `updatedAt == request.time`.
11. **Verified Non-Anonymous Gate**:
    - `isVerifiedUser()` enforces both `email_verified == true` and `firebase.sign_in_provider != 'anonymous'`.
12. **URL & Self-Report Hardening**:
    - `exclusivePosts.imageUrl` rejects whitespace, quotes, angle brackets, and backslashes (`^https://[^\s<>"'\\]+$`).
    - `userProfiles.favoriteClub` / `favoriteClubAr` require non-empty strings (`1..60`).
    - `commentReports` rejects self-reporting (`commentAuthorId != request.auth.uid`).

## 2. Attack Checks (All Return PERMISSION_DENIED)
1. Unverified email matching owner attempting `/admins` write or `/exclusivePosts` write.
2. Non-owner user attempting to grant themselves admin in `/admins/{selfUid}`.
3. Non-admin user creating/updating/deleting `/exclusivePosts`, `/highlights`, `/settings/breakingBanner`, or `/settings/matchOfTheDay`.
4. Injecting `javascript:` URL or malformed characters into `exclusivePosts.imageUrl` or arbitrary HTML/URL into `highlights.youtubeId`.
5. Injecting `points: 9999` or shadow field into `/contestPicks` or forged badges into `/userProfiles`.
6. Writing `/contestPicks/{otherUid}_{matchId}` or `/userProfiles/{otherUid}` as a different user.
7. Submitting negative or > 20 scores in `/contestPicks`.
8. Mutating `authorId` or `createdAt` on `/exclusivePosts` or `createdBy`/`createdAt` on `/highlights` update.
9. Updating `/matches/{matchId}/comments/{commentId}` or `/commentReports/{reportId}`.
10. Non-admin user reading/listing `/commentReports`.
11. Self-reporting one's own comment in `/commentReports`.
12. ID poisoning (> 128 chars or invalid chars) on any path variable or `matchOfTheDay.matchId`.

