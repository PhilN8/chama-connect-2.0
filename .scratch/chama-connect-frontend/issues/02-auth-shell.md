# 02: Authentication tracer and protected shell

**What to build:** A visitor can sign up with full name, email, Kenyan phone, and password, sign in with email/password or the corrected demo shortcut, stay signed in, reach a dashboard shell placeholder, and sign out. Signed-in visitors are redirected away from auth pages and unauthenticated dashboard visits redirect to sign-in with a safe internal return path.

**Blocked by:** 01 (Branch, guidance skill, and shadcn foundation).

**Status:** ready-for-agent

- [ ] A single typed API client foundation handles JSON calls and normalizes `{ error }` failures with HTTP status, with adapter unit tests written at the agreed HTTP-mocked seam
- [ ] Shared auth-aware site header and footer render on public pages and show correct signed-in/signed-out navigation
- [ ] Sign-up and sign-in use TanStack Form + Zod with aligned validation and clear inline/API errors
- [ ] Sign-up omits `globalRole`, creates a session, and redirects to `/dashboard` with accurate copy
- [ ] Demo shortcut signs in with `wajahiru.kamau@chamaconnect.io` / `Password@123`
- [ ] Sign-in redirects only to internal `next` paths
- [ ] Auth pages redirect signed-in users to the dashboard; dashboard routes redirect unauthenticated users to `/sign-in?next=...`
- [ ] Dashboard shell placeholder includes sidebar navigation, mobile sheet, signed-in user greeting, and working sign-out
- [ ] Lint, typecheck, checks, and build pass
