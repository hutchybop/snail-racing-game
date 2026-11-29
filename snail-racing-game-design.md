# snail Race: Race Night

## Game Design Draft and Implementation Brief

**Purpose:** A family-friendly multiplayer snail-racing betting game played together around one screen.

**Technology:** HTML, CSS and JavaScript for the application interface and game logic, with Phaser handling the graphical race presentation.

This document captures the current draft design. It is a starting point for implementation and playtesting, not a final balancing specification. Values such as probabilities, attribute weights and event frequencies should be tuned through simulation.

For v1 implementation, `docs/v1-spec.md` and GitHub Issue #1 are authoritative. If this draft conflicts with those sources, follow `docs/v1-spec.md` and treat this draft as exploratory.

---

# 1. Game overview

snail Race: Race Night is a multiplayer snail-racing betting game. Players begin with the same bankroll and compete to have the most money after ten races.

One person acts as the host/bookie and operates the shared screen. Players take turns using that screen to place bets and participate in race decisions.

The game combines:

1. **Snail generation:** New computer-generated snails with individual abilities, personalities and appearances.
2. **Race preparation:** Course layouts, ground conditions, snail statistics and betting odds.
3. **Betting:** Players place simple win bets.
4. **Interactive racing:** Snails race in Phaser, with occasional group decisions and unexpected events.
5. **Enhancement auctions:** On selected races, players can bid to enhance different snails.
6. **Race settlement:** Bets are paid out and the leaderboard is updated.

## Core meeting settings

| Feature            | Current design                                                         |
| ------------------ | ---------------------------------------------------------------------- |
| Players            | 2–8                                                                    |
| Races per meeting  | 10                                                                     |
| Snails per race    | 6–8                                                                    |
| Starting bankroll  | **£100 per player**                                                    |
| Betting type       | **Win only**                                                           |
| Race presentation  | 2D animated race using Phaser                                          |
| Snail source       | Computer-generated                                                     |
| Race interaction   | Group voting; majority wins                                            |
| Auctions           | Occasional; multiple players can win enhancements for different snails |
| Snail information  | Most statistics visible; some characteristics hidden                   |
| Overall atmosphere | Balanced between strategy and unpredictability                         |

**Objective:** Finish the ten-race meeting with more money than the other players.

---

# 2. Snail generation and statistics

Every race introduces a new group of computer-generated snails. Their names, appearances, characteristics and statistics are generated automatically.

Each snail has seven core attributes, rated from 1–10.

| Attribute         | Purpose                                       |
| ----------------- | --------------------------------------------- |
| Speed             | Determines basic running speed                |
| Stamina           | Determines how well the snail maintains speed |
| Acceleration      | Ability to increase speed quickly             |
| Agility           | Ability to handle bends and difficult terrain |
| Temperament       | How consistently the snail performs           |
| Mud tolerance     | Ability to handle soft and heavy ground       |
| Finishing ability | Ability to produce a late-race effort         |

## Example snail

**Thunder Pants**

- Age: 5
- Running style: Front Runner
- Estimated odds: 3/1
- Speed: 9
- Stamina: 5
- Acceleration: 8
- Agility: 6
- Temperament: 3
- Mud tolerance: 4
- Finishing ability: 7

This represents a fast snail with good acceleration, but poor consistency and stamina. It might lead comfortably early in a race before struggling towards the finish.

## Snail personalities and running styles

Each snail also receives a running style. These are behavioural characteristics rather than additional numerical attributes.

| Running style | Behaviour                                       |
| ------------- | ----------------------------------------------- |
| Front Runner  | Attempts to lead from the start                 |
| Stalker       | Maintains a position behind the leaders         |
| Closer        | Conserves energy and accelerates late           |
| All-rounder   | Adapts to different race situations             |
| Wildcard      | Inconsistent performance, potentially brilliant |

Running styles should influence how the snail behaves during the simulation and how it uses its attributes.

## Hidden characteristics

Most snail statistics should be visible to players, but some characteristics should remain hidden.

Possible hidden characteristics include:

- A snail secretly dislikes sharp bends.
- A snail performs exceptionally well in rain.
- A snail has a hidden finishing bonus.
- A snail is more unpredictable than its published temperament suggests.

Players should have enough information to make informed bets, but not enough to predict every outcome.

Most snails should perform broadly in line with their published statistics. Hidden characteristics should be occasional and should add uncertainty without making the visible statistics meaningless.

---

# 3. Courses and racing conditions

Every race should have a different course. Use a collection of predefined course profiles rather than generating completely arbitrary track shapes.

Course characteristics include:

| Characteristic     | Examples                           |
| ------------------ | ---------------------------------- |
| Ground             | Firm, good, soft, heavy, muddy     |
| Distance           | Short, medium, long                |
| Layout             | Straight, oval, figure-eight       |
| Bends              | Gentle, sharp, multiple            |
| Obstacles/features | Puddles, uneven ground, loose turf |
| Weather            | Dry, rain, windy                   |

## How conditions affect snails

Course conditions interact with snail attributes:

- A snail with high speed benefits from a firm, straight course.
- A snail with high stamina benefits from a long race.
- A snail with high agility performs better on sharp bends.
- A snail with high mud tolerance performs better in heavy conditions.
- A snail with poor temperament might struggle in unpredictable weather.

The snail with the best overall statistics should not automatically be the best snail for every race. Course suitability must influence performance and betting odds.

## Unexpected course features

A course can occasionally contain an unexpected feature that is revealed during the race.

Examples:

| Course event           | Potential effect                                               |
| ---------------------- | -------------------------------------------------------------- |
| Deep mud patch         | Reduces speed, particularly for snails with poor mud tolerance |
| Sharp bend             | Tests agility                                                  |
| Loose gravel           | Introduces a chance of stumbling or losing speed               |
| Strong headwind        | Penalises snails with poor stamina                             |
| Waterlogged section    | Makes the track slower                                         |
| Short downhill section | Benefits snails with good acceleration                         |

These features must affect the simulation as well as the visual presentation. For example, a snail that struggles in mud should actually lose ground when it reaches a muddy section.

Known course conditions are shown before betting. Unexpected features are revealed during the race.

---

# 4. Snail performance and race simulation

The race should be driven by an underlying simulation, not by a purely random movement system.

Snail statistics, stamina, temperament, running style and course suitability determine performance. Random events add uncertainty but should not determine everything.

## Six-stage race structure

Each race is divided into six stages:

| Stage | Race section  | Main influences                    |
| ----- | ------------- | ---------------------------------- |
| 1     | Starting gate | Acceleration                       |
| 2     | Early race    | Speed                              |
| 3     | First bend    | Agility                            |
| 4     | Middle race   | Speed and stamina                  |
| 5     | Final bend    | Stamina and temperament            |
| 6     | Home straight | Finishing ability and acceleration |

The distance covered by each snail is calculated at every stage. The Phaser presentation animates the snails according to the simulation output.

## Suggested performance calculation

A simplified initial performance score could be:

`M = 0.30S + 0.20A + 0.15T + 0.10G`

Where:

- `S` = Speed
- `A` = Acceleration
- `T` = Stamina
- `G` = Agility

This is only an initial example, not the complete race algorithm. The simulation should also account for:

1. Course suitability.
2. Current stamina.
3. Running style.
4. Temperament and consistency.
5. Random performance variation.
6. Active race events or enhancements.

The resulting movement value determines how far the snail travels during that stage.

## Dynamic stamina

Stamina is a dynamic value during a race.

- A snail starts with its full stamina reserve.
- Energy decreases as the snail races.
- A snail with poor stamina might start strongly, lead early and lose speed in the final stages.
- A snail with excellent stamina might start slowly, maintain a consistent pace and overtake others in the home straight.

Stamina should be a meaningful part of race strategy and snail suitability.

## Randomness and balancing

Randomness should be introduced at individual race stages rather than using one random number to decide the entire race.

A snail might perform slightly above or below its expected ability at each stage.

A snail with excellent statistics should generally perform well, but should not be guaranteed to win.

Initial balancing target:

- Approximately 70–80% of performance based on snail ability, course suitability and race conditions.
- Approximately 20–30% based on random variation and event effects.

These are development targets, not established probabilities. They must be tuned through simulated races and playtesting.

---

# 5. Interactive gameplay

Players should influence the race occasionally, but should not control individual snails throughout it. Constant input would make races cumbersome and could allow players to deliberately sabotage snails.

Instead, introduce occasional **race decisions**.

## Group voting

At selected points in a race, the app presents a decision. Everyone votes, and the majority decision wins.

The resulting decision influences the race. Snails react differently according to their characteristics.

Example: **The pace is slowing**

The snails are bunching together. The group must choose what happens next.

- **Push the pace:** Forces a faster pace. Benefits speed and acceleration but consumes more stamina.
- **Conserve energy:** Reduces the pace. Benefits snails with stamina and may create a stronger finish.

The majority vote determines which option is applied.

## Other possible group decisions

- Take the inside or outside route around a bend.
- Push through a muddy section or conserve energy.
- Choose an aggressive or cautious pace for the final straight.
- Respond to a sudden change in weather or track conditions.

Limit these to approximately one or two decisions per race. They should create involvement without slowing the game down.

A tie-breaking rule should be defined during implementation. A simple option is for the host/bookie to make the final decision when votes are tied.

---

# 6. Snail enhancement auctions

The enhancement auction is a special mechanic that should occur in selected races, not every race.

Call this event **The Stable Auction**.

## How it works

At the beginning of selected races, the app announces that an enhancement auction is available.

For example, an auction might occur in races 3, 6 and 9 of a ten-race meeting. The schedule can vary between meetings.

Players can bid to purchase an opportunity to enhance a snail of their choosing.

**Multiple players can win auctions and enhance different snails in the same race.**

For example:

| Player   |  Bid | Snail selected |
| -------- | ---: | -------------- |
| Player 1 |  £50 | Thunder Pants  |
| Player 2 | £100 | Big Dave       |
| Player 3 |  £75 | Sir Gallops    |

If all three bids win under the auction rules, each player enhances their selected snail.

The auction should have clear rules for:

- Minimum bid.
- Whether bids are open or secret.
- How ties are resolved.
- Whether there is a maximum number of enhancements per snail.
- Whether a player can win more than one enhancement in a race.
- When the auction closes.

These details remain to be finalised.

## Random enhancement cards

After winning an auction, the player receives a random enhancement.

| Enhancement      | Effect                              |
| ---------------- | ----------------------------------- |
| Fresh legs       | Additional stamina                  |
| Speed training   | Increased speed                     |
| Better shoes     | Improved performance on firm ground |
| Expert jockey    | Improved acceleration               |
| Mud specialists  | Improved mud tolerance              |
| Late preparation | Increased finishing ability         |

Possible enhancement levels:

- Minor: +1 to an attribute.
- Moderate: +2 to an attribute.
- Major: +3 to an attribute.

Enhancements apply to the selected snail for that race only.

The winning bidder pays their bid regardless of which enhancement they receive. This makes the auction a strategic gamble: a player might pay to improve speed but receive a stamina enhancement instead.

For v1, enhancements are applied after betting closes and before race simulation. Locked bettor odds do not change after betting close.

The auction should add strategy without allowing money alone to guarantee the best snail. Enhancement strength and frequency need careful balancing.

---

# 7. Random race events

Create a library of race events that the game can select from. These are separate from the known course conditions.

For example, a muddy course is known before betting. A sudden rain shower or loose patch of ground might happen unexpectedly.

Initial examples:

| Event             | Effect                                                                   |
| ----------------- | ------------------------------------------------------------------------ |
| Mud explosion     | A snail hits a deep muddy patch; mud tolerance determines the speed loss |
| Second wind       | A random snail receives a temporary speed boost                          |
| Loose shell plate | A snail temporarily loses speed                                          |
| Crowd favourite   | A snail receives a confidence boost and performs slightly better         |

Start with approximately 20 event types, divided into positive, negative and neutral events.

Some events should affect individual snails, while others affect the whole field.

Events should not completely override snail ability. A poor snail should not become a guaranteed winner because of one random event.

The event system should support:

- Conditions for when an event can occur.
- Probability or rarity.
- Which snails are affected.
- The mechanical effect on the simulation.
- A corresponding visual effect and commentary.

---

# 8. Betting system

Keep betting deliberately simple.

**The only bet type is WIN.**

A player selects one snail and stakes an amount of money on that snail to finish first.

Do not implement Place, Each Way, Forecast or Exacta betting.

## Odds calculation

Odds are calculated automatically using:

- Snail statistics.
- Course suitability.
- Ground conditions.
- Running style.
- Hidden characteristics, where relevant to the probability model.
- Post-betting enhancements affect simulation outcomes, not locked bettor odds.

The app estimates each snail's probability of winning and converts that into betting odds.

Example:

| Snail         | Illustrative win probability | Decimal odds | Fractional odds |
| ------------- | ---------------------------: | -----------: | --------------: |
| Thunder Pants |                          25% |          3.0 |             2/1 |
| Big Dave      |                          20% |         3.75 |            11/4 |
| Sir Gallops   |                          15% |          5.0 |             4/1 |
| Flatulence    |                          12% |         6.25 |            21/4 |
| Slow Motion   |                          10% |          7.5 |            13/2 |
| Last Resort   |                           5% |         15.0 |            14/1 |

These figures are illustrative. The remaining probability represents other outcomes and the bookmaker's margin.

The odds should be calculated from the snail statistics rather than assigned randomly. Statistics must have a meaningful relationship with performance.

## Betting rules

| Rule              | Setting                                                                             |
| ----------------- | ----------------------------------------------------------------------------------- |
| Starting bankroll | **£100 per player**                                                                 |
| Bet type          | **Win only**                                                                        |
| Minimum bet       | £10 (initial proposal)                                                              |
| Maximum bet       | £25 per race (initial proposal)                                                     |
| Multiple bets     | Players may place multiple win bets on different snails, subject to the stake limit |
| Bet changes       | Not permitted after betting closes                                                  |
| Winnings          | Automatically added to the player's balance                                         |
| Debt              | Players cannot bet more money than they have                                        |

The minimum and maximum stakes are provisional and should be playtested against the £100 starting bankroll.

For v1, odds are locked at betting close. Any post-betting Stable Auction enhancement affects simulation only and does not mutate locked settlement odds.

A winning bet pays according to the displayed odds. The exact payout convention (stake returned plus winnings, or total return) must be made clear in the interface.

---

# 9. Ten-race meeting

A complete game consists of ten races. New snails, courses, conditions and events make each race different.

Example meeting schedule:

| Race | Example name        | Theme / special feature      |
| ---: | ------------------- | ---------------------------- |
|    1 | Opening Stakes      | Standard race                |
|    2 | The Muddy Mile      | Heavy ground                 |
|    3 | The Stable Auction  | Enhancement available        |
|    4 | The Sprint          | Short distance               |
|    5 | The Long Haul       | Stamina-focused              |
|    6 | The Jockey's Choice | Interactive race and auction |
|    7 | The Wildcard        | Unpredictable conditions     |
|    8 | The Grand Bend      | Agility-focused              |
|    9 | The Last Chance     | Enhancement available        |
|   10 | The Championship    | Final race                   |

The actual race names and conditions should be randomly generated, so every meeting feels different.

Possible special race types:

- **Sprint races:** Short distance; speed is important.
- **Endurance races:** Stamina becomes critical.
- **Mud races:** Ground conditions heavily influence performance.
- **Technical races:** Multiple bends and obstacles.

The tenth race should feel like the finale, but the game should not artificially manipulate results to help losing players. The winner should be whoever has made the best decisions throughout the meeting.

---

# 10. Application screens and presentation

The application should have two distinct visual experiences:

1. **Main application interface:** HTML, CSS and JavaScript.
2. **Actual race:** Phaser.

Betting interfaces, player management and leaderboards do not need to be built inside the game engine.

## Suggested screens

### Screen 1 – Race Night Lobby

- Player list.
- Player bankrolls.
- Race progress.
- Meeting leaderboard.
- Host controls.

### Screen 2 – Snail Paddock

- Generated snails.
- Snail names and appearances.
- Visible statistics.
- Running styles.
- Any information that is intentionally hidden should remain undisclosed.
- Course information and conditions.

### Screen 3 – Betting Office

- Players take turns placing bets.
- Each player selects a snail to win.
- Stake entry and available balance.
- Displayed odds and potential return.
- Betting closes before the race begins.

### Screen 4 – The Race

Phaser takes over.

- Animated snails.
- Scrolling racecourse.
- Visible finish line.
- Position indicator for each snail.
- Race commentator.
- Race-event notification area.
- Race progress indicator.
- Group voting interface when a decision is triggered.

### Screen 5 – Results

- Finishing positions.
- Winning snail.
- Betting results.
- Updated player balances.
- Updated meeting leaderboard.

## Phaser racing experience

Build the race from a side-on perspective, similar to an old-school 2D Flash game.

Each snail should have animation states:

1. Standing.
2. Starting.
3. Galloping.
4. Accelerating.
5. Struggling.
6. Stumbling.
7. Celebrating.

Snails move independently according to the simulation.

**Important separation:** The race simulation calculates the result. Phaser displays and animates that result; it should not determine the result itself.

---

# 11. Technical architecture

The proposed technology stack is:

- HTML for application structure.
- CSS for interface styling.
- JavaScript for game logic and application behaviour.
- Phaser for the 2D racing presentation.

## Separation of responsibilities

**Application interface**

- Navigation.
- Player management.
- Betting screens.
- Auction interface.
- Leaderboard.
- Meeting progress.

**Game logic**

- Snail generation.
- Snail statistics.
- Course generation.
- Race simulation.
- Odds calculation.
- Betting settlement.
- Race events.
- Auction and enhancement rules.

**Phaser**

- Racecourse rendering.
- Snail sprites and animation.
- Race presentation.
- Visual effects.
- Race commentary presentation.
- Displaying simulation progress and results.

## Suggested project structure

```text
snail-race/
│
├── index.html
│
├── src/
│   ├── app/
│   │   ├── main.js
│   │   ├── navigation.js
│   │   └── game-state.js
│   │
│   ├── game/
│   │   ├── snail-generator.js
│   │   ├── snail-statistics.js
│   │   ├── course-generator.js
│   │   ├── race-simulator.js
│   │   ├── race-events.js
│   │   ├── betting-engine.js
│   │   └── auction-engine.js
│   │
│   ├── phaser/
│   │   ├── game-config.js
│   │   ├── race-scene.js
│   │   ├── snail-sprites.js
│   │   ├── track.js
│   │   └── effects.js
│   │
│   ├── ui/
│   │   ├── lobby.js
│   │   ├── paddock.js
│   │   ├── betting.js
│   │   ├── results.js
│   │   └── leaderboard.js
│   │
│   └── styles/
│       └── main.css
│
└── assets/
    ├── snails/
    ├── tracks/
    ├── backgrounds/
    ├── sounds/
    └── effects/
```

Initially, keep everything client-side. A game played by a family around one screen does not require a backend or database.

Persistent player profiles, saved meetings and multiplayer networking can be considered later if needed.

---

# 12. Balancing considerations

| Potential problem             | Recommended solution                                                |
| ----------------------------- | ------------------------------------------------------------------- |
| Favourite wins too often      | Introduce meaningful performance variation                          |
| Outsiders win too frequently  | Keep random effects within controlled limits                        |
| Statistics become meaningless | Make course suitability and attributes genuinely affect results     |
| Auctions become too powerful  | Limit auctions to selected races and balance enhancement strength   |
| Betting takes too long        | Set a betting countdown and maximum number of bets                  |
| Races become repetitive       | Vary course layouts, conditions and events                          |
| Players get bored waiting     | Display leaderboard and player betting summaries                    |
| One player dominates          | Do not artificially help losing players; retain genuine competition |

## Simulation testing

Build a race simulation that can run without Phaser.

This allows thousands of races to be simulated quickly and analysed.

Test:

- How frequently favourites win.
- How frequently outsiders win.
- Whether stamina is sufficiently important.
- Whether course conditions make a difference.
- Whether enhancements are too powerful.
- Whether the odds accurately represent performance.
- Whether different running styles produce noticeably different race patterns.
- Whether hidden characteristics add interest without making the game feel unfair.

This is much easier than trying to balance the game by repeatedly watching animations.

---

# 13. Development roadmap

Do not attempt to build everything at once. Develop in the following order.

## Phase 1 – Snail generation and race simulation

Build the underlying game engine.

- Generate snails.
- Generate statistics and running styles.
- Generate courses.
- Calculate odds.
- Simulate races.
- Produce finishing positions.
- Test the simulation without graphics.

**Highest priority:** The game must be fun and statistically coherent before investing heavily in presentation.

## Phase 2 – Phaser racing

- Build the racecourse.
- Create snail sprites.
- Animate snail movement.
- Display race positions.
- Introduce race events.
- Add commentary and sound.

## Phase 3 – Multiplayer betting

- Player registration.
- £100 starting bankrolls.
- Turn-based betting.
- Win-only betting calculations.
- Race settlement.
- Leaderboard.

## Phase 4 – Interactive mechanics

- Group voting.
- Race decisions.
- Tie-breaking rule.
- Stable auctions.
- Multiple winning bidders.
- Random enhancements.

## Phase 5 – Complete Race Night

- Ten-race meetings.
- Special courses.
- Additional race events.
- Sound effects.
- Animations.
- Final winner presentation.
- Full playtesting and balancing.

---

# 14. Current recommended rules summary

| Feature               | Decision                                                  |
| --------------------- | --------------------------------------------------------- |
| Players               | 2–8                                                       |
| Game length           | 10 races                                                  |
| Starting money        | **£100 per player**                                       |
| Snails                | 6–8 generated per race                                    |
| Snail attributes      | 7                                                         |
| Snail running styles  | 5                                                         |
| Course conditions     | Randomised                                                |
| Snail suitability     | Stat-dependent                                            |
| Race format           | Six-stage simulation                                      |
| Race graphics         | 2D Phaser                                                 |
| Random events         | Approximately 20 event types initially                    |
| Player interaction    | 1–2 group decisions per race                              |
| Decision method       | **Everyone votes; majority wins**                         |
| Enhancement auctions  | Approximately 3 per meeting                               |
| Auction participation | **Multiple players can win and enhance different snails** |
| Snail information     | **Most statistics visible; some characteristics hidden**  |
| Betting               | **Win only**                                              |
| Winner                | Player with the most money after race 10                  |

---

# 15. Outstanding design decisions for implementation

The following details are intentionally left open for the next design and development stage.

1. **Auction rules:** Open or secret bids, minimum and maximum bids, tie handling, and limits on how many enhancements can be applied to one snail.
2. **Voting ties:** The host/bookie can make the final decision, or another simple tie-breaker can be chosen.
3. **Betting stakes:** Confirm whether the proposed £10 minimum and £25 maximum per race are appropriate for a £100 starting bankroll.
4. **Payout convention:** Make it explicit whether displayed returns include the original stake.
5. **Race simulation:** Tune attribute weights, stamina consumption, random variation and event probabilities through automated simulation.
6. **Race event frequency:** Decide how often unexpected events should occur without overwhelming the underlying snail performance.
7. **Snail generation:** Decide how much variation there should be in overall snail quality, and ensure that generated fields contain a useful range of favourites and outsiders.

These decisions should be made before treating the rules as final.

---

## Guidance for the coding agent

Treat this document as the current game design brief.

- Preserve the simple **WIN-only** betting system.
- Use **£100** as the starting bankroll for every player.
- Make the race simulation independent of Phaser rendering.
- Make snail statistics and course conditions materially affect race outcomes.
- Keep most statistics visible, with a limited number of hidden characteristics.
- Use occasional random events rather than allowing randomness to dominate the race.
- Resolve group race decisions through majority voting.
- Allow multiple players to win enhancement auctions and enhance different snails.
- Keep auctions occasional rather than including them in every race.
- Build and test the simulation before spending substantial effort on graphical assets and animation.
- Do not silently add extra betting types or change the agreed core rules.

The aim is a game that is easy for family members to understand, entertaining to watch, and rewarding for players who study the snails and make good betting decisions.
