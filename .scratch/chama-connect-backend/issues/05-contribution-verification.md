# 05: Contribution verification

**What to build:** A chama officer other than the contributor can approve or reject a pending contribution, completing the money-handling loop: submit pending → officer verifies → totals count it.

**Blocked by:** 03 (Invitations & joining), 04 (Contributions: submit & list).

**Status:** ready-for-agent

- [ ] An `ACTIVE` `ADMIN` or `TREASURER` of the contribution's chama can verify or reject a `PENDING` contribution, flipping it to `VERIFIED` or `REJECTED`
- [ ] The contributor can never verify or reject their own contribution, even when they hold an Admin or Treasurer role in that chama
- [ ] `MEMBER` and `SECRETARY` roles cannot verify or reject; non-members and officers of other chamas cannot either
- [ ] Only `PENDING` contributions can be acted on; re-verifying or reversing a decided contribution is rejected
- [ ] Cash and M-Pesa contributions follow the identical pending-then-approved lifecycle
- [ ] Tests use the real invite flow to seat a second officer and verify: happy-path verify/reject, self-verify denial, Member/Secretary denial, cross-chama denial, and decided-contribution denial, through the HTTP endpoints
