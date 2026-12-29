# ChamaConnect Frontend on TanStack Start

Status: ready-for-agent

## Problem Statement

The original Next.js frontend files for ChamaConnect have been supplied for the new TanStack Start application, but they cannot be dropped in as-is: they rely on Next.js routing, server components, server actions, direct database reads, missing modules, incompatible API response shapes and enums, and React Hook Form, and they include screens for features that the backend does not support. Committing the raw files to `main` would also bury the new branch under an unrelated legacy snapshot. The frontend needs to be ported onto the existing backend contract so a user can complete the ChamaConnect demo journey on TanStack Start with shadcn components and TanStack Form, without changing the backend.

## Solution

Port the frontend on a dedicated branch (`feat/frontend-port`) from the supplied legacy files, preserving the emerald visual design and shadcn components while rebuilding the application on TanStack Start primitives. All reads and writes go through the existing `/api/*` HTTP contract using a typed frontend client and TanStack Query; forms use TanStack Form with Zod validation; navigation, guards, and route rendering use TanStack Router; and all data-bearing screens are adapted to the backend's actual roles, statuses, chama types, and response shapes. Unsupported legacy features are removed or deferred. The resulting application supports registration, sign-in, chama onboarding with invitations, membership management, contribution recording/verification, profile management, active-chama switching, and dashboard stats. `to_add` is removed once the port is complete, and main remains untouched.

## User Stories

1. As a developer, I want all frontend porting work committed on a dedicated branch, so that `main` stays clean and reviewable.
2. As a developer, I want the raw legacy folder never committed to git and deleted after porting, so that the repository history does not contain a stale Next.js snapshot.
3. As a developer, I want the Modern Web Guidance skill installed project-locally and its lockfile committed on the branch, so that frontend guidance is available and reproducible.
4. As a developer, I want required shadcn, Base UI, animation, table, icon, and form dependencies installed, so that ported components compile and future shadcn components can be added with the CLI.
5. As a developer, I want the emerald glass design, Tailwind design tokens, dark tokens, Geist typography, and animation styling preserved from the supplied project, so that the redesigned frontend keeps its visual identity.
6. As a developer, I want a root provider layer with TanStack Query and toast notifications, so that data fetching and user feedback work across every route.
7. As a visitor, I want a marketing landing page advertising ChamaConnect's value, features, and supported chama model types, so that I understand the product and can start onboarding.
8. As a visitor, I want calls to action on the landing page to point to the correct sign-up, sign-in, and onboarding routes, so that I never hit a broken link.
9. As a visitor, I want a contact page with contact information, so that I can see how to reach the team without a non-functional form.
10. As a visitor, I want the newsletter submission form removed while its surrounding section remains readable or intentionally simplified, so that I am not invited to submit data that no backend accepts.
11. As a visitor, I want the shared site header to show the correct navigation links and reflect whether I am signed in, so that I can reach dashboard, sign-in, and sign-up appropriately.
12. As a visitor, I want a sign-up form using TanStack Form and shadcn inputs that requires my full name, email, valid Kenyan phone number, and matching password confirmation, so that my account is created with the backend's required fields.
13. As a visitor, I want sign-up validation errors explained inline and API errors shown clearly, so that I can correct mistakes without guessing.
14. As a new user, I want signing up to create my session and send me straight to the dashboard without misleading email-verification copy, so that I can begin using the app immediately.
15. As a registered user, I want to sign in with email and password using TanStack Form, so that I can access my dashboard.
16. As a demo reviewer, I want a one-click demo sign-in using the seeded demo account credentials, so that I can preview a populated account during a demonstration.
17. As a signed-in user, I want to sign out from the dashboard shell and be returned to the sign-in page, so that I can end my session safely.
18. As a signed-in user, I want visits to sign-in or sign-up page to redirect me to the dashboard, so that I don't see login forms while already authenticated.
19. As a visitor, I want protected dashboard routes to redirect me to sign-in with a `next` target, and after signing in I want to return only to internal app paths, so that authentication guards are safe and convenient.
20. As a signed-in user, I want a persistent session across reloads, so that I am not repeatedly asked to log in.
21. As a signed-in user without any chama, I want a 3-step onboarding wizard to create one, so that I can define its name, description, type, and minimum contribution amount.
22. As a signed-in user, I want onboarding to support only the backend's chama types (`TABLE_BANKING` and `MERRY_GO_ROUND`), so that created chamas satisfy the backend contract.
23. As a signed-in user, I want to optionally invite members by email and role during onboarding, so that I can build the group immediately after creation.
24. As a signed-in user, I want a chama to be created before invitations are sent sequentially, and I want failed invitations reported with retry guidance rather than losing the created chama, so that partial failures are transparent and recoverable.
25. As a signed-in user, I want onboarding available from both the dashboard shell and the public onboarding URL (which redirects unauthenticated visitors to sign-in first), so that navigation paths converge on the same wizard.
26. As a signed-in user with multiple chamas, I want a chama switcher that lists my active memberships with role labels, so that I can change the active chama context.
27. As a signed-in user, I want my selected active chama persisted in a cookie and validated against my memberships, defaulting to my first active membership, so that chama-scoped pages reload consistently.
28. As a signed-in user with no chamas, I want clear empty states instead of errors on the dashboard, so that I know to start onboarding.
29. As a signed-in user, I want dashboard overview cards showing active member count and total verified contributions for my active chama, so that I can see the group's size and savings at a glance.
30. As a signed-in user, I want the dashboard to avoid inventing a growth rate when the backend reports null, so that presented figures remain truthful.
31. As an invited user, I want to see my pending invitations on the dashboard overview with chama name, role, and expiry, so that I can accept them deliberately.
32. As an invited user, I want accepting an invitation to refresh my memberships and active chama context, so that the newly joined chama becomes usable immediately.
33. As a signed-in user, I want the pending invitations card hidden when I have no pending invitations, so that the dashboard stays clean.
34. As a chama member, I want a members page listing names, emails, roles, joined dates, and statuses for my active chama, so that I can see who is in the group.
35. As a chama member, I want to search members by name/email and filter by role, so that I can find people quickly.
36. As an Admin, I want an invite-member action on the members page to send an invitation by email and role for the active chama, so that I can grow the group without leaving the page.
37. As a non-Admin member, I want invite and deactivate controls hidden, while server authorization remains authoritative, so that the interface matches my permissions.
38. As an Admin, I want to deactivate an active member with confirmation using their membership identifier, and I want deactivation hidden for my own membership, so that I avoid accidentally removing myself.
39. As a chama member with the right role, I want a contributions page showing amounts, statuses, payment methods, dates, and resolved member names for my active chama, so that I can follow savings activity.
40. As an Admin, Treasurer, or Secretary, I want the contributions list to show every contribution in my chama as permitted by the backend, and as a Member I want only my own contributions shown, so that role scoping is respected by the API and reflected in the UI.
41. As a chama member, I want contribution filters for member, status, minimum/maximum amount, and date range wired to the backend query parameters, so that the list reflects server-side filtering.
42. As a chama member, I want contribution rows sorted and paginated in the browser with TanStack Table, so that large lists remain usable even though the backend returns the full result set.
43. As an Admin, Treasurer, or Member, I want a record-contribution dialog requiring an amount at or above the chama minimum and a payment method of CASH or MPESA, so that my contribution is submitted as PENDING for verification.
44. As a Secretary, I want no record-contribution action, so that the UI matches the server's role matrix.
45. As an Admin or Treasurer, I want Verify and Reject actions on other members' PENDING contributions but not my own, so that second-person approval can happen from the table.
46. As an Admin or Treasurer, I want contribution and dashboard stat data to refresh after recording, verifying, or rejecting, so that totals are never stale.
47. As a signed-in user, I want a Profile Info tab showing my editable display name and phone number plus read-only email, global role, and member-since date, so that my account details stay accurate.
48. As a signed-in user, I want profile updates validated against the same name and Kenyan phone rules as the backend, so that changes are accepted on the first attempt.
49. As a signed-in user, I want a Profile Security tab to change my password by supplying my current password and matching new password confirmation, so that I can rotate credentials securely.
50. As a signed-in user, I want the unsupported Email and Invite tabs removed from Profile, so that I am not shown non-functional features.
51. As a user, I want unsupported legacy features—SACCO search/linking, change-email, notifications bell, permission guard UI, and legacy Next API handlers—removed or deferred, so that the interface never calls endpoints the backend does not serve.
52. As a user, I want validation and API errors normalized from the backend's `{ error }` shape into clear inline or toast messages, so that failures are understandable.
53. As a user, I want loading, submitting, empty, and success states on data tables and forms, so that every interaction feels responsive.
54. As a mobile user, I want the dashboard shell, navigation sheet, and forms to remain usable on small screens, so that group management works on any device.
55. As a developer, I want a single typed API client/adapter seam that maps backend responses, enums, and error shapes for every screen, so that response handling is consistent and unit-testable.
56. As a developer, I want form validation schemas to match backend rules, so that client-side validation and server enforcement agree.
57. As a developer, I want all existing backend tests and frontend typecheck, lint, formatting, and build checks to pass on the branch, so that the port does not regress the backend contract.
58. As a reviewer, I want the complete demo chain to be manually walkable in the browser against a seeded database, so that the frontend is proven end to end before completion.

## Implementation Decisions

- **Branch and repository hygiene:** Create the branch `feat/frontend-port` from the current `main` before committing anything. Port code into the application's source tree on that branch. The legacy `to_add` directory is reference input only: never commit it, and delete it once the port is complete. Restore the noise-only working-tree change to the generated route tree before starting.
- **Skill installation:** Install the Modern Web Guidance skill project-locally through the existing Vercel Skills CLI workflow and commit the resulting skill files and lockfile update on the feature branch. Follow its guidance during implementation.
- **Frontend stack:** TanStack Start file-based routing, TanStack Router navigation and search params, TanStack Query for all data reads and mutations, TanStack Form with Zod validation for all forms, TanStack Table for contribution/member table sorting and pagination, Better Auth React client for session-aware UI, and shadcn components on the Base UI flavor with Tailwind CSS v4. Remove React Hook Form from the design.
- **Backend contract is fixed:** Do not change backend routes, schemas, response shapes, validation, authorization, tests, or seed data. The frontend consumes only the existing `/api/*` endpoints: auth, chama creation, memberships, chama members, chama stats, membership deactivation, invitations, invitation acceptance, profile read/update/password change, and contribution create/list/verify.
- **Typed API client/adapter seam:** One frontend API client module is the only place that talks to `/api/*` directly. It owns request JSON handling, uniform `{ error }` extraction and HTTP status handling, and adapters that map backend payloads into frontend view models. Adapters cover chama type/role/status enum normalization, nested membership-with-chama shapes, members rows with membership identifiers, stats fields (including null growth rate), contribution rows joined to member names, and profile/session fields. Screens never perform ad-hoc raw fetches.
- **Rendering and data flow:** Route components do not query the database or import Drizzle. Data is loaded through TanStack Query hooks backed by the typed API client. Mutations invalidate the relevant query keys (memberships, active chama stats, members, contributions, invitations, session/profile) so dependent screens refresh. Server-side route guards use the session endpoint/auth API for redirects, while client components use the Better Auth client for session-dependent UI.
- **Auth behavior:** Sign-up requires full name, email, valid Kenyan phone number, and password of at least 8 characters with confirmation. The sign-up payload omits `globalRole`, and success redirects to the dashboard because the backend establishes the session without email verification. Sign-in keeps a demo-account shortcut corrected to the seeded demo email `wajahiru.kamau@chamaconnect.io` with password `Password@123`. Redirect `next` values are accepted only when they are internal application paths. Authenticated users visiting sign-in or sign-up are redirected to the dashboard; unauthenticated users visiting protected dashboard routes are redirected to sign-in with `next`.
- **Routing map:** Preserve the supplied route paths for landing, contact, sign-in, sign-up, public onboarding (`/onboard-chama`), dashboard overview, dashboard members, dashboard contributions, dashboard profile, and dashboard onboarding (`/dashboard/onboard-chama`). Fix the supplied landing CTA that pointed to a nonexistent registration route. The public onboarding route requires authentication and redirects to sign-in with a next target when unauthenticated; it renders the same wizard as the dashboard onboarding route, with the dashboard route using the dashboard shell.
- **Active chama state:** The active chama is stored in an `activeChamaId` cookie, defaulted to the first active membership, and validated against the user's active memberships. A shared active-chama context/hook exposes the current membership, role, and chama details. Changing chama updates the cookie and invalidates chama-scoped queries so stats, members, and contributions refresh for the new chama.
- **Onboarding wizard:** One shared 3-step wizard: (1) chama details with name, description, type limited to `TABLE_BANKING`/`MERRY_GO_ROUND`, and positive integer minimum contribution; (2) optional member invitation rows with email and role; (3) review and create. Submission calls chama creation first, then sends invitations sequentially. Invitation failures do not roll back the created chama; the UI reports failed invites and offers retry guidance. The newly created chama becomes active and the user lands on the dashboard.
- **Dashboard overview:** Shows active member count and total verified contributions from the chama stats endpoint, presented with the backend's null growth rate shown as unavailable rather than fabricated. A pending-invitations card lists invitations from the profile invitations endpoint with chama name, role, and expiry; accepting calls the accept endpoint, then refreshes memberships, active chama, and invitations. The card is hidden when empty.
- **Members:** Lists members of the active chama with name, email, role, joined date, and status. Search by name/email and role filtering use the members endpoint query parameters. The invite dialog is visible only to Admins and posts to the invite endpoint for the active chama. Deactivation is an Admin-only action with a confirmation dialog, hidden for the caller's own membership, and uses the membership identifier returned by the members endpoint.
- **Contributions:** The page uses the active chama ID. Filters for member, status, minimum amount, maximum amount, and date range map to the contributions endpoint query parameters. Contribution rows resolve contributor names by combining contribution `userId` values with the active chama's member list. Sorting and pagination are client-side with TanStack Table. Record-contribution is available to Admin/Treasurer/Member roles and hidden for Secretary; the dialog validates integer amount at or above the active chama's minimum contribution and a CASH or MPESA payment method. Verify/Reject actions appear only for Admin/Treasurer roles on PENDING contributions from other contributors. All mutations invalidate contributions and stats.
- **Profile:** Profile has only Info and Security tabs. Info shows editable display name and phone number (validated with backend-equivalent rules) plus read-only email, global role, and member-since date, loading from/updating the profile endpoints. Security changes password with current password, new password, and confirmation via the change-password endpoint. The legacy Email and Invite tabs are removed.
- **Design and styling:** Preserve the supplied emerald glass visual system, Tailwind tokens, dark tokens, animation patterns, and Base UI shadcn primitives. Replace Next font loading with a TanStack Start-compatible local/CSS Geist font setup. Add a shared root provider/toaster layer and preserve responsive dashboard shell and mobile navigation sheet behavior. Use shadcn CLI configuration with the Base UI style so future components can be added consistently.
- **Removed legacy scope:** Do not port Next API route handlers or server components that read the database directly. Defer/remove SACCO search and linking, contact/newsletter submissions, change-email, notifications bell and notifications hook, mock SACCO data, permission guard UI, and Next-specific auth-server files. Preserve only the static contact page content and supporting copy.
- **Error and state handling:** API failures surface as clear inline errors and/or toast notifications using the backend's error message. Forms show field-level errors, disable submit while pending, and present success/empty/loading states. Client validation mirrors backend constraints (Kenyan phone, name length, password length, chama type enums, positive minimum contribution, role enums, contribution minimum).

## Testing Decisions

- **Highest existing seam — HTTP contract:** The existing black-box backend test suite against disposable Postgres remains the authoritative verification of server behavior and the `/api/*` contract. No backend tests are modified or added unless a frontend adapter discovers an actual backend defect, which would be raised rather than silently changing the contract.
- **New automated seam — frontend API adapter:** Vitest tests cover the typed API client/adapter module as pure functions with HTTP mocked at the fetch boundary. Tests assert that every backend response shape maps to the intended frontend view model, that `{ error }` responses become normalized failures with status/message, that enum and field-name conversions are correct, and that chama type/role/status mappings match backend values. Form validation schemas are tested for the same boundary rules as backend validation. Tests describe externally visible data mapping and validation behavior rather than internal helper structure.
- **Prior art:** Follow the backend suite's behavior-focused style and domain vocabulary. Existing frontend unit test harness is not present; use the existing Vitest setup and add only what is needed for pure adapter/schema tests, avoiding a component DOM/E2E framework by default.
- **Manual acceptance seam:** A browser walkthrough of the demo chain against the running app and seeded database verifies UI integration: sign up or use demo login, create a chama with a minimum contribution and invitations, accept an invitation, view members, record a contribution, verify it from another eligible role, and observe updated stats. This is the acceptance check for UI flows not covered by unit tests.
- **CI gates:** Completion requires formatting/check, lint, typecheck, existing tests, and production build to pass. If the manual walkthrough exposes a gap that pure adapter tests cannot cover, discuss adding a higher UI test seam before introducing new test infrastructure.
- **Form behavior verification:** Client-side form validation rules are tested through exported schemas for representative valid/invalid inputs; UI submission behavior is checked in the manual walkthrough.

## Out of Scope

- Backend feature work, schema changes, migrations, seed changes, new API endpoints, or changes to backend test expectations.
- SACCO search/linking and SACCO chama type.
- Contact form and newsletter submission persistence or email delivery.
- Change-email verification flow.
- Notifications bell, notifications persistence, or notification APIs.
- Granular permission guard UI; server enforcement remains authoritative.
- Playwright or full browser E2E test infrastructure, unless explicitly revisited.
- Deploying the frontend or modifying CI/CD workflows.
- Changing backend authentication strategy, adding OAuth, password reset, or email verification flows.
- Rebuilding features from the legacy app that have no corresponding backend behavior.

## Further Notes

- The legacy frontend folder is incomplete: shared utilities, server auth helpers, database/schema re-exports, validation schemas, onboarding state/types, permission helpers, mock data, and notifications hooks referenced by its components are absent. The port recreates only the behavior required by the agreed scope rather than restoring unsupported legacy modules.
- The legacy frontend's API responses use a `{ success, message, data }` envelope and older field/enum names; the current backend uses domain-object responses, `{ error }` failures, and uppercase enums. The adapter layer is the deliberate bridge, and no screen should depend on legacy envelope assumptions.
- The legacy dashboard server pages query the database directly. That pattern is intentionally not carried over; all frontend data access goes through the HTTP contract to avoid duplicating authorization and persistence logic.
- The frontend port is intentionally scoped to the existing backend demo chain: chama creation, membership and invitation administration, contribution recording/verification, stats, and profile management. Deferred UI features are removed or clearly unavailable rather than mocked with success responses.
- The raw legacy folder must be deleted before the branch is considered complete, and no changes should be committed to `main`.
