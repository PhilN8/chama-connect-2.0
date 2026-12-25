# 07: Members management

**What to build:** Members of the active chama can see and filter the member list; Admins can invite new members by email and role and deactivate other active members with confirmation.

**Blocked by:** 05 (Active chama, dashboard overview, and pending invitations).

**Status:** ready-for-agent

- [ ] Members page lists active chama members with name, email, role, joined date, and status
- [ ] Search by name/email and role filter use the members endpoint query parameters
- [ ] Admin-only invite dialog sends email and role for the active chama, with validation and error handling
- [ ] Non-Admins do not see invite or deactivate controls
- [ ] Admin-only deactivate confirmation uses the membership identifier and is hidden for the caller's own membership
- [ ] Deactivating refreshes the member list and related counts/stats
- [ ] Adapter tests cover members rows/query parameters at the agreed seam
- [ ] Lint, typecheck, checks, and build pass
