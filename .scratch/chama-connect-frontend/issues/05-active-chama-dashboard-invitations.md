# 05: Active chama, dashboard overview, and pending invitations

**What to build:** A signed-in user can switch between their active chama memberships, see that chama's active member count and verified contribution total, and accept pending invitations from a dashboard card that disappears when empty.

**Blocked by:** 04 (Chama onboarding wizard).

**Status:** ready-for-agent

- [ ] Active chama is stored in an `activeChamaId` cookie validated against `/api/chama/memberships`, defaulting to the first active membership, and exposed through a shared context/hook
- [ ] Chama switcher lists memberships using the real nested `chama` shape with role labels and shows an empty state when the user has no chamas
- [ ] Switching chama updates the cookie and refreshes chama-scoped queries
- [ ] Dashboard overview shows active member count and total verified contributions; null growth rate is shown as unavailable rather than fabricated
- [ ] Pending invitations card lists chama name, role, and expiry and is hidden when empty
- [ ] Accepting an invitation calls the accept endpoint and refreshes memberships, active chama, and invitations
- [ ] Adapter tests cover memberships, stats, and invitations at the agreed seam
- [ ] Lint, typecheck, checks, and build pass
