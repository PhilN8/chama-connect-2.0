# 09: Integration verification and legacy cleanup

**What to build:** The ported frontend is complete and clean: the raw legacy folder is removed, unsupported legacy controls are absent, the full demo chain works in the browser, and all verification gates pass.

**Blocked by:** 03 (Landing and contact pages), 04 (Chama onboarding wizard), 05 (Active chama, dashboard overview, and pending invitations), 06 (Profile info and security), 07 (Members management), 08 (Contributions workflow).

**Status:** ready-for-agent

- [ ] Raw legacy folder is deleted and never committed
- [ ] Unsupported legacy screens/controls (SACCO search, change-email, notifications, permission guard, Next API handlers) are absent
- [ ] Manual browser walkthrough completes: signup or demo login, create chama, invite, accept invitation, view members, record contribution, verify as another eligible user, observe updated stats
- [ ] Integration gaps found during the walkthrough are fixed
- [ ] `npm run check`, `lint`, `typecheck`, all tests, and `build` pass
