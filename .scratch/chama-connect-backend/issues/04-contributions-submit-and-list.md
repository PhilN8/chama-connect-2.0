# 04: Contributions: submit & list

**What to build:** A member can record a contribution to their chama and everyone can see contributions at the scope their role allows. Submissions are always pending approval, and chama minimums are enforced at submission time.

**Blocked by:** 02 (Chama creation & memberships). May run in parallel with 03.

**Status:** ready-for-agent

- [x] An `ACTIVE` `ADMIN`, `TREASURER`, or `MEMBER` can submit a contribution to their own chama with a positive integer KES amount and a payment method of `CASH` or `MPESA`, recorded against themselves
- [x] A `SECRETARY` cannot submit contributions; non-members and deactivated/pending memberships cannot submit
- [x] Amounts below the chama's `minContributionAmount` are rejected server-side in the uniform error shape
- [x] Every accepted submission starts as `PENDING` regardless of payment method; v1 never writes `SELF_VERIFIED`
- [x] `GET /api/contributions` scopes results by role: Members see only their own; Admins, Treasurers, and Secretaries see all of the chama's
- [x] Listing supports filtering by member, amount range, date range, and status, and always stays within the caller's chama context
- [x] Tests verify submission, below-minimum rejection, Secretary/non-member rejection, pending initial status, and each role's list scope and filters through the HTTP endpoints
