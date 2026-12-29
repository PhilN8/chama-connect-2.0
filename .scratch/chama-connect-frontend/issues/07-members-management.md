# 07: Members management

**What to build:** Members of the active chama can see and filter the member list; Admins can invite new members by email and role and deactivate other active members with confirmation.

**Blocked by:** 05 (Active chama, dashboard overview, and pending invitations).

**Status:** done

- [x] Members page lists active chama members with name, email, role, joined date, and status
- [x] Search by name/email and role filter use the members endpoint query parameters
- [x] Admin-only invite dialog sends email and role for the active chama, with validation and error handling
- [x] Non-Admins do not see invite or deactivate controls
- [x] Admin-only deactivate confirmation uses the membership identifier and is hidden for the caller's own membership
- [x] Deactivating refreshes the member list and related counts/stats
- [x] Adapter tests cover members rows/query parameters at the agreed seam
- [x] Lint, typecheck, checks, and build pass
