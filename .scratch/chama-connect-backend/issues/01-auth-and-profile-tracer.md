# 01: Auth & profile tracer

**What to build:** A working account foundation: a visitor can sign up, log in, and stay signed in, and a signed-in user can maintain their profile. This also establishes the disposable-database HTTP test harness every later ticket verifies through.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Signup requires name, email, Kenyan phone number, and password, and persists the user with a working credential account
- [ ] Invalid phone numbers, missing fields, and duplicate emails are rejected with the uniform `{ error }` shape and a correct HTTP status
- [ ] Login establishes an HttpOnly, SameSite=Lax session lasting seven days; logout ends it; the session survives across requests because auth is backed by the database
- [ ] A signed-in user can view their profile (display name, email, phone, member-since date)
- [ ] A signed-in user can update their display name and phone number; nobody can update another user's profile
- [ ] A signed-in user can change their password only by supplying the correct current password
- [ ] The placeholder starter schema is replaced by the Better-Auth tables plus the user phone number; no domain tables beyond this ticket's needs are required
- [ ] Tests exercise signup → login → profile update → password change end-to-end through the HTTP endpoints against a disposable database
