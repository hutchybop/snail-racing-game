# Glossary

## Stable Auction

A post-betting mechanic that runs after betting closes and before the race runs on a fixed per-Meeting schedule: 6-race Meeting (races 2, 4), 10-race Meeting (races 3, 6, 9), and 14-race Meeting (races 2, 5, 7, 10, 13). Players bid off-app, the host enters the winning player and winning bid, and the winner selects any snail for one random enhancement. The flow is host-advanced in-app (no timer). If there is no auction winner, the race proceeds with no enhancement.

## Enhancement

A temporary race-only stat boost applied to one snail by the Stable Auction flow. In v1, the boost is fixed at +2 to one attribute.

## Meeting

One complete game session. In v1, hosts choose one of three lengths: Short (6 races), Standard (10 races, default), or Long (14 races).

## Winning slip

A winning bet entry recorded after a race for payout calculation. All betting is handled off-app; the app records only winning slips (not losing bets).

## Total paid out

Per-player cumulative amount the app has calculated and paid out from winning slips. Used for informational end-of-meeting stats only. This is not net profit, bankroll, or the official game winner signal.

## Snail attributes

The visible per-snail stat set used in v1 simulation and pre-race cards: Speed, Stamina, Acceleration, Agility, Temperament, Mud tolerance, and Finishing ability. In v1 each attribute is an integer from 1 to 10.

## Course profile

The v1 race-condition categories used for suitability scoring: ground (firm/good/soft/heavy/muddy), distance profile (sprint/standard/endurance), and bend severity (low/medium/high).

## Course suitability

How well a snail's visible attributes match the current Course profile. It is an explicit simulation input and affects race scores.

## Win probability

The model-estimated chance that a snail wins the current race. Decimal odds are derived from this value before betting.

## Locked odds

The decimal odds snapshot fixed at betting close and used for settlement. Locked odds do not change after the post-betting Stable Auction.

## Race score

The per-race simulation score computed for each snail from weighted ability, Course suitability, active modifiers, and bounded randomness. Highest score wins, subject to tie-break rules.

## Host

The person operating the shared screen and entering game data.

## Private bankroll

Paper money managed by players at the table, outside app enforcement.

## Meeting winner

The player with the most private bankroll (paper money) at the end of the Meeting. This outcome is determined at the table, not by app-recorded stats.

## Stats summary

The app's informational end-of-Meeting report. It does not declare the official game winner. In v1 it shows per-player total paid out and winning-slip count, ordered by total paid out (then winning-slip count).
