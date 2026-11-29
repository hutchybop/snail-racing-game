# snail Race: Race Night — V1 Spec Baseline

Status: accepted baseline  
Scope: local couch play on one shared screen

## 1) Product goal

Build a family-friendly snail racing betting game where races are fully computer-generated and visually presented with Phaser, while betting stays simple and quick.

## 2) V1 in scope

- Local shared-screen play only (no networking, no personal devices, no accounts)
- Computer-generated snails and race conditions
- Win-only snail betting
- Stable Auction mechanic (single ruleset)
- Random in-race simulation events (occasional)
- End-of-meeting recap

## 3) V1 out of scope

- Betting on event outcomes
- In-race group voting/decision prompts
- Place/Each-Way/Forecast/Exacta bet types
- App-enforced bankroll validation
- Live mid-game leaderboard revealing who is winning

## 4) Core race flow (v1)

1. Generate race field and conditions.
2. Calculate decimal odds from model win probabilities and open betting.
3. Host closes betting; displayed odds are then locked for settlement and cannot change.
4. If this is an auction race:
   - Host runs off-app bidding.
   - Host enters auction winner + winning bid.
   - Winner chooses any snail.
   - App applies one random enhancement (+2 fixed) to simulation inputs only.
5. Race simulation runs (Phaser presents simulation output).
6. Result is shown.
7. Host records only winning slips for payout calculation.

## 5) Stable Auction rules (v1)

- Name: **Stable Auction**
- Timing: always after betting closes and before race simulation
- Winner count: exactly 1 winner
- Meeting frequency: exactly 3 times per 10-race meeting
- Internal schedule: races 3, 6, 9
- Player-facing behavior: schedule is not explicitly advertised
- Enhancement target: winner may select any snail in that race
- Enhancement strength: fixed +2 to one attribute

## 6) Betting and payout rules (v1)

- Currency: GBP (£)
- Odds format: decimal only
- Odds source: derived from model-estimated win probabilities (not random assignment)
- Overround baseline: 8%
- Decimal odds clamps: min 1.20, max 20.00
- Bet type: win only
- Multiple bets per player per race: allowed
- Minimum bet: £1
- Maximum bet: none enforced by app
- Bankroll: managed by players with paper money (app does not enforce funds)
- Odds lock: locked at betting close and used unchanged for settlement
- Auction impact on odds: none after lock; post-betting auction affects simulation outcome only
- Payout formula: `stake × decimal odds`
- Rounding: nearest whole pound

## 7) Tracking and visibility rules

- App records winning payout entries only (winning slips)
- App does not record losing bets
- Winning-slip player identity constraint (v1): `playerName` must be 1-40 characters with no leading/trailing whitespace
- App stores per-player **total paid out** (not net bankroll/profit)
- Mid-game running winner visibility is suppressed
- Final recap after last race includes per-player totals and interesting stats

## 8) Simulation behavior constraints

- Simulation drives outcomes; Phaser only visualizes outcomes
- Winner is not selected by "lowest odds wins"; outcomes come from simulation race scores
- Visible snail attributes are fixed at integer 1-10 values for:
  - Speed
  - Stamina
  - Acceleration
  - Agility
  - Temperament
  - Mud tolerance
  - Finishing ability
- Course profile categories for v1:
  - Ground: firm / good / soft / heavy / muddy
  - Distance profile: sprint / standard / endurance
  - Bend severity: low / medium / high
- v1 race score baseline uses:
  - weighted base ability (0.70)
  - course suitability adjustment (0.20)
  - active modifiers such as auction/event effects (0.10)
- Per-snail random variation is bounded to ±8% of pre-random race score
- If race-score ties occur, tied snails use seeded 1-10 tie-break rolls and reroll until one unique highest roll remains
- Random events are allowed but capped at max 1 per race
- Default event occurrence target: ~35% of races
- Events should add uncertainty without dominating snail ability
- Meeting Engine simulation must support deterministic tests via injected seeded randomness

## 9) Pacing and configuration

- Default meeting length: 10 races
- Target duration: ~45–60 minutes
- Meeting length should be configurable later (e.g., short/standard/long presets)

## 10) Build order

1. Headless simulator + odds engine
2. Auction integration into post-betting simulation inputs
3. Betting/payout calculator UI
4. Phaser race presentation
5. Final recap and stats

## 11) Acceptance checks for v1

- Auction runs only after betting close and before race simulation, and only on 3/6/9
- App can calculate payouts from winning slips using decimal odds and GBP rounding
- App locks settlement odds at betting close and does not mutate those odds after post-betting auction
- App computes race outcomes by simulation model behavior rather than deterministic favorite-only selection
- Mid-game does not expose cumulative leader
- Events occur occasionally and never exceed 1 per race
- Full 10-race meeting is playable on one shared screen with host operation
