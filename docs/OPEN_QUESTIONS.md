# Open questions

Items marked VERIFY in RULES.md require confirmation against the corresponding official rulebook/almanac before implementation.

- [ ] Seafarers: maximum ship supply per player and scenario victory targets.
- [ ] Cities & Knights: 13 VP target; second setup settlement as a city; event-die resolution order.
- [ ] Cities & Knights: barbarian track cadence, tie rewards, and exact loser selection when metropolises are skipped.
- [ ] Cities & Knights: robber activation timing; knight promotion costs, mighty-knight requirements, activation/movement/displacement limits.
- [ ] Cities & Knights: city-wall hand-limit effect and component maximum.
- [ ] Cities & Knights: level-3 improvement perks, metropolis transfer rules, progress-card draw timing and hand limit.
- [ ] Seafarers + Cities & Knights: which road actions and knight movement rules apply to ships.
- [ ] 5-6 player phase: special building phase details and whether it is in scope for base release.
- [ ] Verify official turn/setup rules for 2-player and 5–8 participant base games; current implementation applies the existing setup and turn flow uniformly, as documented in `DECISIONS.md`.
- [x] Domestic counter-offer sequencing — one counter-offer level addressed only to the original proposer; see `DECISIONS.md` (Phase 2b).
- [x] Domestic trade bundles — multiple resource types may appear on either side, with positive counts and no overlapping resource types; see `DECISIONS.md` (Phase 2b).
- [x] Online domestic-trade consent flow — explicit acceptance before atomic transfer, public decline state, cancellation/replacement, and documented offer lifetime; see `DECISIONS.md` (Phase 2b).
- [ ] Debug helpers: add replayable/test-only controls for next dice, resource grants and setup skipping. The current debug panel is read-only because direct state mutation would break deterministic replay.
- [ ] Touch usability: verify the implemented pinch gesture on a physical phone/tablet; desktop coverage uses wheel/buttons and recenter.
- [ ] Add a sound toggle and persistent reduced-motion preference; current motion respects the operating-system preference, and theme preference persists.
- [ ] Confirm the canonical fixed beginner board and the exact scope of balanced generation when Phase 3 maps begin.
- [ ] **2026-12-04 — Default board for 5–8 players (BUGS O15).** Rooms without a chosen map use the 19-tile default board for every player count. With random bots, 20–25% of 7- and 8-player games on that board never finish. Should rooms with more than 4 players default to a generated map of matching size (as `pnpm sim` does), or keep the default board? Current behaviour unchanged until decided.
