# 08: Contributions workflow

**What to build:** The active chama's contributions can be filtered on the server, viewed with contributor names, recorded by eligible roles, and verified or rejected by an Admin or Treasurer other than the contributor.

**Blocked by:** 05 (Active chama, dashboard overview, and pending invitations).

**Status:** ready-for-agent

- [ ] Contributions page uses the active chama and wires member, status, min/max amount, and date filters to the contributions endpoint query parameters
- [ ] Contributor names are resolved from user identifiers using the active chama's member list
- [ ] Table supports client-side sorting and pagination with TanStack Table and clear empty/loading states
- [ ] Record-contribution dialog is visible to Admin, Treasurer, and Member roles (not Secretary), validates amount at or above the chama minimum and CASH/MPESA payment method, and submits a pending contribution
- [ ] Verify and Reject actions appear only for Admin/Treasurer roles on other contributors' pending contributions
- [ ] Mutations invalidate contributions and dashboard stats queries
- [ ] Adapter tests cover contribution list/filter/enum mapping at the agreed seam
- [ ] Lint, typecheck, checks, and build pass
