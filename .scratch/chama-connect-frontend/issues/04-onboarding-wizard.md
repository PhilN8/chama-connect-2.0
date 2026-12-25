# 04: Chama onboarding wizard

**What to build:** A signed-in user can create a chama through a shared 3-step wizard available on the public onboarding route (auth-gated) and in the dashboard shell, choose its type and minimum contribution, optionally invite members by email and role, and land on the dashboard with the new chama active even if some invitations fail.

**Blocked by:** 02 (Authentication tracer and protected shell).

**Status:** ready-for-agent

- [ ] Shared 3-step wizard covers chama details (name, description, `TABLE_BANKING`/`MERRY_GO_ROUND`, positive integer minimum contribution), optional member invitations, and review/create
- [ ] Onboarding forms use TanStack Form + Zod; chama creation payload matches the backend contract
- [ ] Final submit creates the chama first, then sends invitations sequentially and reports failed invitations with retry guidance without rolling back the created chama
- [ ] New chama is selected as active and the user is redirected to the dashboard
- [ ] `/onboard-chama` redirects unauthenticated visitors to sign-in with `next=/onboard-chama`; `/dashboard/onboard-chama` renders in the dashboard shell
- [ ] SACCO search/linking is absent
- [ ] Schema/adapter tests cover onboarding validation and payload mapping at the agreed seam
- [ ] Lint, typecheck, checks, and build pass
