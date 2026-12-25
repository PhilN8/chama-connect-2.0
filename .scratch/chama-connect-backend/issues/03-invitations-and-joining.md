# 03: Invitations & joining

**What to build:** An Admin can invite people to their chama by email and role, and an invited person — after signing up if they have no account — can accept and become a member. Inviting a non-user never creates an account for them.

**Blocked by:** 01 (Auth & profile tracer), 02 (Chama creation & memberships).

**Status:** ready-for-agent

- [x] An Admin of a chama can invite an email with a role of `ADMIN`, `TREASURER`, `SECRETARY`, or `MEMBER`; non-Admins cannot invite
- [x] Invitations are created `PENDING` with a 48-hour expiry, whether or not the email already has an account; no user account is created at invite time
- [x] A second pending invitation for the same (chama, email) is rejected in the uniform error shape
- [x] A signed-in user can list their own pending invitations (matched by their account email) and nobody else's
- [x] Acceptance requires a signed-in user whose email matches the invitation; wrong-email, expired, already-accepted, and non-pending acceptances are rejected (expiry is evaluated lazily at accept/list time)
- [x] Accepting creates an `ACTIVE` membership with the invited role, or reactivates the existing `DEACTIVATED` membership row without duplicating it
- [x] Tests verify the full path — invite a non-user, sign up, accept, membership visible — plus invitee role assignment and each rejection case above, through the HTTP endpoints
