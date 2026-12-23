# 02: Chama creation & memberships

**What to build:** A signed-in user can create a chama and immediately administer it: they become its Admin, can see their chamas and roles, can browse the member list, and can deactivate a member. This ticket also establishes per-request membership loading — the role context every later endpoint enforces against.

**Blocked by:** 01 (Auth & profile tracer).

**Status:** ready-for-agent

- [x] Creating a chama requires name, description, a type of `TABLE_BANKING` or `MERRY_GO_ROUND`, and a positive integer `minContributionAmount` in KES; other types are rejected
- [x] The creator atomically becomes an `ACTIVE` `ADMIN` member of the new chama (single transaction; no chama without its creator membership)
- [x] `GET /api/chama/memberships` lists the caller's chamas with their role in each, and never lists anyone else's memberships
- [x] `GET /api/chama/:id/members` requires an active membership in that chama and supports search by name/email and filtering by role
- [x] An Admin can deactivate a member of their chama; the row is retained with `DEACTIVATED` status, and deactivation is not deletion
- [x] A deactivated or pending membership grants no access to member lists or any other chama data
- [x] One membership row per (chama, user) is enforced by the database, surfacing violations in the uniform error shape
- [x] Tests verify creation, creator-as-Admin, membership listing, member search/filter, deactivation, and denied access for non-members and deactivated members through the HTTP endpoints
