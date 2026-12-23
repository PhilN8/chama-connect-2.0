# ChamaConnect Backend Foundation (TanStack Start)

Status: ready-for-agent

## Problem Statement

A previous Next.js hackathon project, ChamaConnect, demonstrated digital chama management but had backend flaws that broke its core workflows: contributions could not be created or verified through any endpoint, minimum contribution amounts were stored but never enforced, self-verification and cash-approval rules existed only as an unused permission helper, accepting an invitation could create a user with no credential account who could never log in, email changes sent a verification email without completing the change, and the permission layer was never populated with the caller's memberships, so chama-scoped roles granted nothing server-side. The project is now being replicated on TanStack Start for a new hackathon, backend-first, because the frontend files from the original will be supplied later and need a working contract to land on. The replication must address the demo-blocking flaws first and simplify requirements to the most foundational slice, adding features back only after that slice works end to end.

## Solution

Build the foundational backend kernel on the existing TanStack Start scaffold: persisted Better-Auth email/password authentication on Drizzle/Postgres, chama creation with persisted type and minimum contribution, membership and invitation management, and contribution creation/verification with all governance rules enforced server-side. The documented `/api/*` HTTP contract from the original project is preserved exactly so the original frontend files can drop in later. Success is defined by one demo chain: sign up, create a chama, invite a member, the member signs up and accepts, the member submits a contribution at or above the chama minimum, an Admin or Treasurer other than the contributor verifies it, and dashboard totals reflect the verified amount. Everything outside that chain is explicitly deferred.

## User Stories

1. As a visitor, I want to sign up with my name, email, Kenyan phone number, and password, so that I can start using ChamaConnect.
2. As a registered user, I want to log in with email and password, so that I receive a secure seven-day session and can access my chamas.
3. As a signed-in user, I want to stay signed in across page reloads, so that I am not asked to log in repeatedly during a demo.
4. As a user, I want to view my profile details (display name, email, phone, member-since date), so that I can confirm my account information is correct.
5. As a user, I want to update my display name and phone number, so that my profile stays accurate.
6. As a user, I want to change my password by proving knowledge of my current password, so that I can rotate credentials safely.
7. As a user, I want to create a chama with a name, description, type, and minimum contribution amount, so that my group exists with its rules recorded.
8. As a chama creator, I want to automatically become an active Admin of the chama I created, so that I can immediately manage it.
9. As a user, I want to choose whether my chama is a table-banking group or a merry-go-round group, so that the dashboard describes my group correctly instead of defaulting every chama to one type.
10. As a user, I want to see a list of the chamas I belong to with my role in each, so that I can switch my active chama context.
11. As an Admin, I want to invite people to my chama by email with a chosen role (Admin, Treasurer, Secretary, or Member), so that I can build the group.
12. As a person who already has an account, I want invited chamas to appear as pending invitations for my email, so that I can accept them deliberately.
13. As a person without an account, I want my invitation to remain pending until I sign up, so that accepting it never creates a credential-less account I cannot log in to.
14. As a signed-in user, I want to accept a pending invitation addressed to my email, so that I become a member of that chama with the invited role.
15. As a signed-in user, I want to be prevented from accepting an invitation addressed to a different email or one that has expired, so that invitations cannot be hijacked or used late.
16. As an Admin, I want duplicate pending invitations to the same email for the same chama to be rejected, so that one person gets one clear invitation.
17. As an Admin, I want to deactivate a member instead of deleting them, so that their contribution history stays intact.
18. As a deactivated member who is invited again, I want my existing membership reactivated, so that I do not end up with duplicate membership records.
19. As an Admin, Treasurer, or Secretary, I want to see all members of my chama, so that I can administer the group.
20. As a member viewer, I want to search members and filter them by role, so that I can find people in larger chamas quickly.
21. As a member, I want to record a contribution to my chama with an amount and a payment method (cash or M-Pesa), so that my savings are tracked.
22. As a member, I want my contribution to be rejected when it is below my chama's minimum contribution amount, so that group rules are enforced consistently.
23. As a member, I want to see my own contributions, filtered by member, amount, date, and status, so that I can follow my savings.
24. As an Admin or Treasurer, I want to see every contribution in my chama regardless of contributor, so that I can oversee group funds.
25. As a Secretary, I want to see every contribution in my chama without being able to submit or verify contributions, so that I can keep records without approving money.
26. As an Admin or Treasurer, I want to verify or reject another member's pending contribution, so that cash and M-Pesa contributions are approved by an officer of the group.
27. As a contributor, I want it impossible to verify my own contribution even if I hold an Admin or Treasurer role, so that approval is always a second pair of eyes.
28. As a member, I want every submitted contribution, cash or M-Pesa alike, to start as pending, so that no money counts toward totals before approval.
29. As a member of one chama, I want my role in that chama to grant nothing in another chama where I hold a lesser role, so that permissions stay scoped to each group.
30. As a user with a deactivated or pending membership, I want that membership to grant no access to chama data, so that removed members stop seeing group information.
31. As an Admin, I want dashboard totals for my active chama (active member count and total verified contributions), so that I can see the group's size and savings at a glance.
32. As a judge or reviewer, I want a seed command that creates working demo accounts and realistic demo chamas, so that I can sign in and see the full workflow immediately.
33. As a demo user, I want demo contributions seeded at or above each chama's minimum and verified only by someone other than the contributor, so that demo data obeys the same rules as real data.
34. As a new user with no chamas, I want empty states rather than errors, so that I can complete onboarding from scratch.
35. As a frontend developer landing the original UI files later, I want the documented `/api/*` endpoints to behave as documented, so that existing screens work without a data-layer rewrite.

## Implementation Decisions

- **Stack (from the existing scaffold):** TanStack Start on Nitro, Drizzle ORM against Postgres, Better-Auth wired to the same database via its Drizzle adapter. The starter placeholder schema is replaced by the domain schema; no SQLite is introduced.
- **Authentication:** Email/password only. Signup requires name, email, Kenyan phone number (validated `+254…`/`0…` formats, stored on the user), and password. Sessions are HttpOnly, `SameSite=Lax`, seven-day expiry, server-side. Email verification is not sent and does not block signup in v1; the verification flag exists but is unused. The global role (`USER` | `SYSTEM_ADMIN`) is stored but confers no special powers in v1.
- **API surface:** The original HTTP contract is preserved as TanStack Start server routes. Endpoints in the kernel:
  - Better-Auth's native endpoints under `/api/auth/*` (signup, login, logout, session).
  - `POST /api/chama/create` — creates a chama and its creator membership atomically.
  - `GET /api/chama/memberships` — lists the caller's memberships with chama and role, for active-chama switching.
  - `GET /api/chama/:id/members` — members of a chama, searchable by name/email and filterable by role.
  - `GET /api/chama/:id/stats` — active member count and total verified contributions (integer KES) for one chama; growth rate returned as `null`.
  - `POST /api/chama/memberships/:id/deactivate` — sets a membership to `DEACTIVATED`; never deletes the row.
  - `POST /api/profile/invite` — creates a pending invitation (chama, email, role) for the caller's chama.
  - `GET /api/profile/invitations` — lists the caller's pending invitations (matched by the signed-in user's email).
  - `POST /api/profile/accept-invitation` — accepts an invitation by ID.
  - `PUT /api/profile/update` — updates display name and phone number.
  - `PUT /api/profile/change-password` — changes password after verifying the current password, delegating to Better-Auth.
  - `POST /api/contributions` — submits a contribution to a chama.
  - `GET /api/contributions` — lists contributions scoped by the caller's role, with member, amount-range, date-range, and status filters.
  - `POST /api/contributions/:id/verify` — verifies or rejects a pending contribution.
- **Data model:**
  - Better-Auth tables (`user`, `session`, `account`, `verification`), with an added phone number on the user.
  - `chama`: name, description, `type` ∈ {`TABLE_BANKING`, `MERRY_GO_ROUND`}, `minContributionAmount` (integer KES). All required at creation; no defaults.
  - `chama_membership`: unique per (chama, user); `role` ∈ {`ADMIN`, `TREASURER`, `SECRETARY`, `MEMBER`}; `status` ∈ {`ACTIVE`, `PENDING`, `DEACTIVATED`}.
  - `invitation`: chama, email, role, `status` ∈ {`PENDING`, `ACCEPTED`, `EXPIRED`}, `expiresAt` 48 hours after creation. No token column in v1.
  - `contribution`: chama, contributor, `amount` (integer KES), `paymentMethod` ∈ {`CASH`, `MPESA`}, `status` ∈ {`PENDING`, `VERIFIED`, `REJECTED`, `SELF_VERIFIED`}. `SELF_VERIFIED` is a valid stored value for parity but v1 never writes it.
- **Authorization:** The session carries identity only. Every protected endpoint loads the caller's membership for the target chama from the database on each request and requires `ACTIVE` status. Role matrix, enforced server-side:
  - `ADMIN` / `TREASURER`: view all chama contributions, create own contributions, verify/reject others' contributions.
  - `SECRETARY`: view all chama contributions; cannot create or verify.
  - `MEMBER`: view and create only own contributions; cannot verify.
  - Nobody may verify a contribution they contributed. Permissions never leak across chamas.
- **Contribution lifecycle:** Every submission starts `PENDING` regardless of payment method. Creation rejects amounts below the chama's `minContributionAmount`. Verify/reject is permitted only for Admin/Treasurer memberships in that chama, only on `PENDING` contributions, and only when the verifier is not the contributor.
- **Invitation lifecycle:** One non-expired `PENDING` invitation per (chama, email). Expiry (48h) is evaluated lazily when invitations are listed or accepted — no background job. Acceptance requires a signed-in user whose email matches the invitation, an unexpired `PENDING` invitation. Accepting creates an `ACTIVE` membership with the invited role, or reactivates the existing `DEACTIVATED` membership row if one exists. No invitation acceptance path ever creates a user account.
- **Validation, errors, transactions:** Every endpoint validates input with a Zod schema. All failures return one error shape, `{ error: string }`, with an appropriate HTTP status; uniqueness violations are mapped to that shape rather than leaking as 500s. Multi-row writes run in a single database transaction: chama creation with the creator's `ADMIN` membership, and invitation acceptance with the membership upsert.
- **Seed:** A `db:seed` command creates the two original demo accounts (wajahiru.kamau@chamaconnect.io / `Password@123`, odhiambo.okoth@chamaconnect.io / `Password@456`) through Better-Auth so their credentials work, seats each user so the other can verify their contributions in at least one shared chama, and adds a minimal-but-real set of members and contributions covering every role and the `PENDING`/`VERIFIED`/`REJECTED` statuses. Seeded contributions respect each chama's minimum and were verified by someone other than the contributor. Full original volume (~50 members, 2M+ KES) is not replicated in v1.
- **Modules:** Auth configuration/persistence; chama + membership administration; invitations; contributions; profile; seed. Frontend pages are out of scope for this spec (original frontend files arrive separately).

## Testing Decisions

- **Seam:** One seam only — the preserved `/api/*` HTTP contract, exercised black-box against a disposable Postgres database. Tests assert HTTP status, JSON response bodies, and resulting persisted state; they never call internal helpers or assert implementation details. (Confirmed with the user before writing this spec.)
- **Acceptance coverage:** The demo chain as one end-to-end scenario (signup with phone → create chama → invite → second-signup accept → contribution at/above minimum → verify by another Admin/Treasurer → stats totals move), plus one focused test per invariant: below-minimum rejection, contributor-cannot-self-verify, Member cannot verify or see others' contributions, Secretary cannot create/verify, cross-chama role isolation, deactivated/pending membership denied, expired or wrong-email invitation acceptance rejected, duplicate pending invitation and duplicate membership rejected, creator is `ADMIN` after creation, deactivation preserves history, re-acceptance reactivates without duplicating membership, stats count verified only, seeded demo accounts can actually log in.
- **Test quality:** Tests describe external behavior in domain vocabulary (chama, membership, contribution, verification). A test is only worth keeping if breaking a server-side rule would make it fail.
- **Prior art:** None — the repository ships without any test harness, test script, or specs. The harness (runner, disposable-database setup, HTTP-level client helpers) is new work introduced alongside the first endpoint tests; the seed script doubles as realistic fixture data but tests must not depend on the demo seed's exact contents.

## Out of Scope

- Email OTP / passwordless login, and any email sending (SMTP, verification emails, invitation emails, email-link acceptance with tokens).
- Verified email change flow (change-email endpoint) and blocking email verification at signup.
- SACCOs as a chama type and any SACCO search (including replacing the original mock search with real data).
- `SYSTEM_ADMIN` powers beyond storing the global role value.
- Contact and newsletter submissions.
- Contribution deletion, editing, or a `SELF_VERIFIED` production path.
- Growth-rate calculation on the dashboard.
- Full-volume seed parity with the original (~50 members, 2M+ KES).
- Migrating endpoints from HTTP route handlers to TanStack server functions.
- Granular per-action ABAC policy engine; the fixed role matrix above is the whole of v1 authorization.
- All frontend work: landing page, dashboard UI, onboarding wizard, and wiring the original frontend files (they arrive separately and land on this contract).
- Granular permission UI guards; server enforcement is authoritative and UI guards, when added, are cosmetic.

## Further Notes

- This spec is the output of a grilling session in which every recommendation was confirmed by the user, with one amendment: chama `type` is limited to `TABLE_BANKING` and `MERRY_GO_ROUND` (no `SACCO`).
- The five demo-blocking flaws from the original project's requirements review are fixed by construction here: contribution create/verify endpoints exist, minimum amounts are enforced, self-verification is server-rejected, ghost users are impossible, and memberships are loaded per request from the database. The remaining original gaps (OTP, email-change completion, SACCO search) are deferred, not silently dropped — see Out of Scope.
- The local Intent tooling referenced in `AGENTS.md` was unavailable in this environment (`npm exec --no -- intent list` failed to find the executable); no replacement was downloaded, per repo instructions. No `GLOSSARY.md` or ADRs exist yet, so domain terms above (chama, membership, invitation, contribution, roles, statuses) follow the original project's vocabulary; formalizing them is left to a future domain-modeling session.
- After this foundation spec, a natural ticket breakdown is: schema + auth persistence, profile, chama + memberships, invitations, contributions + verification, stats, seed, and the HTTP test harness. Each is independently demoable against the seam above.
