# 07: Demo seed

**What to build:** A reviewer can run one seed command and immediately sign in with the original demo accounts to see every workflow populated: chamas, members with varied roles, and contributions in every decided state.

**Blocked by:** 03 (Invitations & joining), 04 (Contributions: submit & list), 05 (Contribution verification).

**Status:** ready-for-agent

- [x] Running the seed command creates the two original demo accounts (wajahiru.kamau@chamaconnect.io and odhiambo.okoth@chamaconnect.io) through Better-Auth, so both can actually log in with their original passwords
- [x] Each demo user is seated so they can verify the other's contributions in at least one shared chama (Admin or Treasurer there, not merely Member)
- [x] Seeded chamas include valid types and minimum contribution amounts, with members covering all four roles
- [x] Seeded contributions cover `PENDING`, `VERIFIED`, and `REJECTED`, are all at or above their chama's minimum, and every verified row was verified by someone other than its contributor
- [x] A reviewer signing in as either demo user can traverse the full demo chain — view chamas, members, and contributions, and see non-zero verified totals in stats — with no manual data fixing
- [x] The seed verifies its own invariants (amounts, verifier ≠ contributor, loginable demo accounts) and fails loudly if any are violated
