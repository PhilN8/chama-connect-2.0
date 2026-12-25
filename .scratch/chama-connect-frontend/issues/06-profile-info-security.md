# 06: Profile info and security

**What to build:** A signed-in user can view and update their display name and phone number, see read-only account details, and change their password, with unsupported profile tabs removed.

**Blocked by:** 02 (Authentication tracer and protected shell).

**Status:** ready-for-agent

- [ ] Profile page has only Info and Security tabs
- [ ] Info tab shows editable display name and phone using TanStack Form + Zod with backend-equivalent validation, persisting via the profile update endpoint and refreshing displayed data
- [ ] Info tab shows read-only email, global role, and member-since date
- [ ] Security tab changes password with current password, new password, and confirmation, surfacing API errors clearly
- [ ] Email and Invite tabs are removed
- [ ] Profile mapper/validation tests cover the agreed seam
- [ ] Lint, typecheck, checks, and build pass
