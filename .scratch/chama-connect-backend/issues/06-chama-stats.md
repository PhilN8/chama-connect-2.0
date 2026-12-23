# 06: Chama stats

**What to build:** A member opening their dashboard can see their active chama's size and savings at a glance: how many active members it has and how much has been verified in total.

**Blocked by:** 05 (Contribution verification).

**Status:** ready-for-agent

- [ ] `GET /api/chama/:id/stats` returns the active member count for the chama (deactivated and pending memberships excluded)
- [ ] Stats return the total of `VERIFIED` contributions only, as an integer KES amount; pending and rejected amounts never count
- [ ] Growth rate is returned as `null` (explicitly not yet defined), never as a fabricated number
- [ ] Stats require an active membership in the target chama; non-members and deactivated members are denied in the uniform error shape
- [ ] A chama with no verified contributions reports zero totals rather than erroring
- [ ] Tests verify counts and totals before and after a verification, the growth-`null` contract, and denied access, through the HTTP endpoints
