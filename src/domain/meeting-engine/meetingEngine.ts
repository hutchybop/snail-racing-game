export interface MeetingEngine {
  createMeeting(input: CreateMeetingInput): void;
  advancePhase(): void;
  setSnailAttributes(input: SetSnailAttributesInput): void;
  setCourseProfile(input: CourseProfile): void;
  setSimulationModifier(input: SetSimulationModifierInput): void;
  recordStableAuctionOutcome(input: RecordStableAuctionOutcomeInput): boolean;
  recordWinningSlip(input: RecordWinningSlipInput): boolean;
  getSnapshot(): MeetingSnapshot;
}

export interface CreateMeetingInput {
  preset: MeetingLengthPreset;
}

export interface CreateMeetingEngineOptions {
  random?: () => number;
}

export type MeetingLengthPreset = "Short" | "Standard" | "Long";
export type RacePhase =
  "Pre-race" | "Betting" | "Auction" | "Running" | "Result" | "Complete";
export type MeetingLifecycle = "Not started" | "In progress" | "Complete";
export type SnailAttributeName = keyof SnailAttributes;

export interface SnailAttributes {
  speed: number;
  stamina: number;
  acceleration: number;
  agility: number;
  temperament: number;
  mudTolerance: number;
  finishingAbility: number;
}

export interface Snail {
  name: string;
  attributes: SnailAttributes;
}

export type GroundCondition = "firm" | "good" | "soft" | "heavy" | "muddy";
export type DistanceProfile = "sprint" | "standard" | "endurance";
export type BendSeverity = "low" | "medium" | "high";

export interface CourseProfile {
  ground: GroundCondition;
  distanceProfile: DistanceProfile;
  bendSeverity: BendSeverity;
}

export interface SetSnailAttributesInput {
  snailName: string;
  attributes: SnailAttributes;
}

export interface SetSimulationModifierInput {
  snailName: string;
  modifier: number;
}

export interface RecordWinningSlipInput {
  playerName: string;
  snailName: string;
  stakeGBP: number;
}

export interface RecordStableAuctionOutcomeInput {
  winnerPlayerName: string | null;
  winningBidGBP: number | null;
  selectedSnailName: string | null;
}

export interface StableAuctionOutcome {
  raceNumber: number;
  winnerPlayerName: string | null;
  winningBidGBP: number | null;
  selectedSnailName: string | null;
  enhancedAttribute: SnailAttributeName | null;
  enhancementAmount: number;
}

export type RandomRaceEventEffect = "surge" | "setback";

export interface RandomRaceEvent {
  raceNumber: number;
  snailName: string;
  effect: RandomRaceEventEffect;
  modifier: number;
}

export interface WinningSlip {
  raceNumber: number;
  playerName: string;
  snailName: string;
  stakeGBP: number;
  decimalOdds: number;
  payoutGBP: number;
}

export interface PlayerStatsSummaryEntry {
  playerName: string;
  totalPaidOutGBP: number;
  winningSlipCount: number;
}

export interface MeetingSnapshot {
  meetingName: string;
  meetingLengthPreset: MeetingLengthPreset;
  totalRaces: number;
  raceNumber: number;
  racePhase: RacePhase;
  lifecycle: MeetingLifecycle;
  snails: ReadonlyArray<Snail>;
  courseProfile: CourseProfile;
  simulationModifierBySnail: Readonly<Record<string, number>>;
  estimatedWinProbabilityBySnail: Readonly<Record<string, number>>;
  decimalOddsBySnail: Readonly<Record<string, number>>;
  lockedDecimalOddsBySnail: Readonly<Record<string, number>> | null;
  winningSnailName: string | null;
  currentRandomRaceEvent: RandomRaceEvent | null;
  randomRaceEvents: ReadonlyArray<RandomRaceEvent>;
  stableAuctionRaceNumbers: ReadonlyArray<number>;
  stableAuctionOutcomes: ReadonlyArray<StableAuctionOutcome>;
  winningSlips: ReadonlyArray<WinningSlip>;
  totalPaidOutByPlayer: Readonly<Record<string, number>>;
  statsSummaryByPlayer: ReadonlyArray<PlayerStatsSummaryEntry>;
}

const racesByPreset: Record<MeetingLengthPreset, number> = {
  Short: 6,
  Standard: 10,
  Long: 14,
};

const stableAuctionRacesByPreset: Readonly<
  Record<MeetingLengthPreset, ReadonlyArray<number>>
> = {
  Short: [2, 4],
  Standard: [3, 6, 9],
  Long: [2, 5, 7, 10, 13],
};

const raceFlow: ReadonlyArray<Exclude<RacePhase, "Complete">> = [
  "Pre-race",
  "Betting",
  "Auction",
  "Running",
  "Result",
];

const meetingName = "snail Race: Race Night";
const houseMargin = 0.08;
const minDecimalOdds = 1.2;
const maxDecimalOdds = 20;
const randomVariationBound = 0.08;
const randomRaceEventOccurrenceRate = 0.35;
const randomRaceEventModifierAmount = 0.18;
const maxPlayerNameLength = 40;

const defaultCourseProfile: CourseProfile = {
  ground: "good",
  distanceProfile: "standard",
  bendSeverity: "medium",
};

const defaultSnailPool: ReadonlyArray<Snail> = [
  {
    name: "Steady Shell",
    attributes: {
      speed: 8,
      stamina: 7,
      acceleration: 7,
      agility: 6,
      temperament: 7,
      mudTolerance: 5,
      finishingAbility: 8,
    },
  },
  {
    name: "Rapid Trail",
    attributes: {
      speed: 7,
      stamina: 6,
      acceleration: 8,
      agility: 7,
      temperament: 6,
      mudTolerance: 6,
      finishingAbility: 7,
    },
  },
  {
    name: "Moon Glide",
    attributes: {
      speed: 6,
      stamina: 8,
      acceleration: 6,
      agility: 8,
      temperament: 7,
      mudTolerance: 8,
      finishingAbility: 6,
    },
  },
  {
    name: "Moss Rocket",
    attributes: {
      speed: 9,
      stamina: 5,
      acceleration: 8,
      agility: 7,
      temperament: 5,
      mudTolerance: 4,
      finishingAbility: 7,
    },
  },
  {
    name: "Pebble Dash",
    attributes: {
      speed: 5,
      stamina: 9,
      acceleration: 5,
      agility: 6,
      temperament: 8,
      mudTolerance: 9,
      finishingAbility: 8,
    },
  },
  {
    name: "Velvet Current",
    attributes: {
      speed: 7,
      stamina: 7,
      acceleration: 6,
      agility: 8,
      temperament: 8,
      mudTolerance: 6,
      finishingAbility: 7,
    },
  },
  {
    name: "Iron Antenna",
    attributes: {
      speed: 6,
      stamina: 8,
      acceleration: 5,
      agility: 5,
      temperament: 9,
      mudTolerance: 8,
      finishingAbility: 8,
    },
  },
  {
    name: "Solar Slither",
    attributes: {
      speed: 8,
      stamina: 6,
      acceleration: 9,
      agility: 7,
      temperament: 6,
      mudTolerance: 4,
      finishingAbility: 6,
    },
  },
  {
    name: "Mist Mariner",
    attributes: {
      speed: 6,
      stamina: 8,
      acceleration: 6,
      agility: 7,
      temperament: 7,
      mudTolerance: 9,
      finishingAbility: 7,
    },
  },
  {
    name: "Copper Curl",
    attributes: {
      speed: 7,
      stamina: 6,
      acceleration: 7,
      agility: 9,
      temperament: 6,
      mudTolerance: 5,
      finishingAbility: 7,
    },
  },
  {
    name: "Nimbus Nudge",
    attributes: {
      speed: 5,
      stamina: 9,
      acceleration: 5,
      agility: 6,
      temperament: 9,
      mudTolerance: 8,
      finishingAbility: 8,
    },
  },
  {
    name: "Clover Coil",
    attributes: {
      speed: 8,
      stamina: 6,
      acceleration: 7,
      agility: 8,
      temperament: 6,
      mudTolerance: 6,
      finishingAbility: 7,
    },
  },
];

const cloneSnails = (snails: ReadonlyArray<Snail>): Array<Snail> =>
  snails.map((snail) => ({
    name: snail.name,
    attributes: { ...snail.attributes },
  }));

const raceFieldSchedulesByPreset: Readonly<
  Record<MeetingLengthPreset, ReadonlyArray<ReadonlyArray<string>>>
> = {
  Short: [
    ["Steady Shell", "Rapid Trail", "Moon Glide"],
    ["Moss Rocket", "Pebble Dash", "Velvet Current"],
    ["Iron Antenna", "Solar Slither", "Mist Mariner"],
    ["Copper Curl", "Nimbus Nudge", "Clover Coil"],
    ["Steady Shell", "Pebble Dash", "Mist Mariner"],
    ["Rapid Trail", "Velvet Current", "Copper Curl"],
  ],
  Standard: [
    ["Steady Shell", "Rapid Trail", "Moon Glide"],
    ["Moss Rocket", "Pebble Dash", "Velvet Current"],
    ["Iron Antenna", "Solar Slither", "Mist Mariner"],
    ["Copper Curl", "Nimbus Nudge", "Clover Coil"],
    ["Steady Shell", "Pebble Dash", "Mist Mariner"],
    ["Rapid Trail", "Velvet Current", "Copper Curl"],
    ["Moon Glide", "Iron Antenna", "Nimbus Nudge"],
    ["Moss Rocket", "Solar Slither", "Clover Coil"],
    ["Steady Shell", "Velvet Current", "Nimbus Nudge"],
    ["Rapid Trail", "Iron Antenna", "Clover Coil"],
  ],
  Long: [
    ["Steady Shell", "Rapid Trail", "Moon Glide"],
    ["Moss Rocket", "Pebble Dash", "Velvet Current"],
    ["Iron Antenna", "Solar Slither", "Mist Mariner"],
    ["Copper Curl", "Nimbus Nudge", "Clover Coil"],
    ["Steady Shell", "Pebble Dash", "Mist Mariner"],
    ["Rapid Trail", "Velvet Current", "Copper Curl"],
    ["Moon Glide", "Iron Antenna", "Nimbus Nudge"],
    ["Moss Rocket", "Solar Slither", "Clover Coil"],
    ["Steady Shell", "Velvet Current", "Nimbus Nudge"],
    ["Rapid Trail", "Iron Antenna", "Clover Coil"],
    ["Moon Glide", "Moss Rocket", "Copper Curl"],
    ["Pebble Dash", "Solar Slither", "Nimbus Nudge"],
    ["Velvet Current", "Mist Mariner", "Clover Coil"],
    ["Steady Shell", "Iron Antenna", "Copper Curl"],
  ],
};

const createRaceField = (
  preset: MeetingLengthPreset,
  raceNumber: number,
): Array<Snail> => {
  const schedule = raceFieldSchedulesByPreset[preset];
  const raceFieldNames = schedule[raceNumber - 1] ?? schedule[0];
  const snailByName = new Map(defaultSnailPool.map((snail) => [snail.name, snail]));
  const raceField = (raceFieldNames ?? []).flatMap((name) => {
    const snail = snailByName.get(name);
    return snail ? [snail] : [];
  });

  if (raceField.length === 0) {
    return cloneSnails(defaultSnailPool.slice(0, 3));
  }

  return cloneSnails(raceField);
};

const clamp = (value: number, minimum: number, maximum: number): number =>
  Math.min(maximum, Math.max(minimum, value));

const toTwoDecimals = (value: number): number => Math.round(value * 100) / 100;

const average = (values: ReadonlyArray<number>): number =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

const asUnit = (value: number): number => clamp(value, 1, 10) / 10;

const isValidAttributeValue = (value: number): boolean =>
  Number.isInteger(value) && value >= 1 && value <= 10;

const areValidAttributes = (attributes: SnailAttributes): boolean =>
  isValidAttributeValue(attributes.speed) &&
  isValidAttributeValue(attributes.stamina) &&
  isValidAttributeValue(attributes.acceleration) &&
  isValidAttributeValue(attributes.agility) &&
  isValidAttributeValue(attributes.temperament) &&
  isValidAttributeValue(attributes.mudTolerance) &&
  isValidAttributeValue(attributes.finishingAbility);

const isValidWinningSlipStake = (stakeGBP: number): boolean =>
  Number.isFinite(stakeGBP) && stakeGBP >= 1;

const isValidAuctionBid = (bidGBP: number): boolean =>
  Number.isFinite(bidGBP) && bidGBP >= 1;

const isValidWinningSlipPlayerName = (playerName: string): boolean => {
  const trimmedName = playerName.trim();
  return (
    trimmedName.length >= 1 &&
    trimmedName.length <= maxPlayerNameLength &&
    trimmedName === playerName
  );
};

const computeBaseAbility = (attributes: SnailAttributes): number =>
  asUnit(attributes.speed) * 0.2 +
  asUnit(attributes.stamina) * 0.2 +
  asUnit(attributes.acceleration) * 0.15 +
  asUnit(attributes.agility) * 0.15 +
  asUnit(attributes.temperament) * 0.1 +
  asUnit(attributes.mudTolerance) * 0.1 +
  asUnit(attributes.finishingAbility) * 0.1;

const computeGroundSuitability = (
  attributes: SnailAttributes,
  ground: GroundCondition,
): number => {
  if (ground === "firm") {
    return average([
      asUnit(attributes.speed),
      asUnit(attributes.acceleration),
      asUnit(attributes.agility),
    ]);
  }

  if (ground === "good") {
    return average([
      asUnit(attributes.speed),
      asUnit(attributes.stamina),
      asUnit(attributes.agility),
    ]);
  }

  if (ground === "soft") {
    return average([
      asUnit(attributes.stamina),
      asUnit(attributes.mudTolerance),
      asUnit(attributes.temperament),
    ]);
  }

  if (ground === "heavy") {
    return average([
      asUnit(attributes.stamina),
      asUnit(attributes.mudTolerance),
      asUnit(attributes.finishingAbility),
    ]);
  }

  return average([
    asUnit(attributes.mudTolerance),
    asUnit(attributes.stamina),
    asUnit(attributes.temperament),
  ]);
};

const computeDistanceSuitability = (
  attributes: SnailAttributes,
  distanceProfile: DistanceProfile,
): number => {
  if (distanceProfile === "sprint") {
    return average([
      asUnit(attributes.speed),
      asUnit(attributes.acceleration),
      asUnit(attributes.finishingAbility),
    ]);
  }

  if (distanceProfile === "standard") {
    return average([
      asUnit(attributes.speed),
      asUnit(attributes.stamina),
      asUnit(attributes.agility),
      asUnit(attributes.temperament),
    ]);
  }

  return average([
    asUnit(attributes.stamina),
    asUnit(attributes.temperament),
    asUnit(attributes.finishingAbility),
  ]);
};

const computeBendSuitability = (
  attributes: SnailAttributes,
  bendSeverity: BendSeverity,
): number => {
  if (bendSeverity === "low") {
    return average([asUnit(attributes.speed), asUnit(attributes.acceleration)]);
  }

  if (bendSeverity === "medium") {
    return average([
      asUnit(attributes.agility),
      asUnit(attributes.temperament),
      asUnit(attributes.speed),
    ]);
  }

  return average([
    asUnit(attributes.agility),
    asUnit(attributes.temperament),
    asUnit(attributes.stamina),
  ]);
};

const computeCourseSuitability = (
  attributes: SnailAttributes,
  courseProfile: CourseProfile,
): number =>
  average([
    computeGroundSuitability(attributes, courseProfile.ground),
    computeDistanceSuitability(attributes, courseProfile.distanceProfile),
    computeBendSuitability(attributes, courseProfile.bendSeverity),
  ]);

const computePreRandomScore = (
  snail: Snail,
  courseProfile: CourseProfile,
  simulationModifierBySnail: Readonly<Record<string, number>>,
): number => {
  const baseAbility = computeBaseAbility(snail.attributes);
  const courseSuitability = computeCourseSuitability(
    snail.attributes,
    courseProfile,
  );
  const activeModifier = clamp(
    simulationModifierBySnail[snail.name] ?? 0,
    -1,
    1,
  );

  const score =
    baseAbility * 0.7 + courseSuitability * 0.2 + activeModifier * 0.1;
  return clamp(score, 0.01, 1);
};

const deriveProbabilitiesAndOdds = (
  snails: ReadonlyArray<Snail>,
  courseProfile: CourseProfile,
  simulationModifierBySnail: Readonly<Record<string, number>>,
): {
  estimatedWinProbabilityBySnail: Record<string, number>;
  decimalOddsBySnail: Record<string, number>;
} => {
  const preRandomScores = snails.map((snail) =>
    computePreRandomScore(snail, courseProfile, simulationModifierBySnail),
  );
  const totalScore = preRandomScores.reduce((sum, score) => sum + score, 0);

  const estimatedWinProbabilityBySnail: Record<string, number> = {};
  const decimalOddsBySnail: Record<string, number> = {};

  for (let i = 0; i < snails.length; i += 1) {
    const snail = snails[i];
    if (!snail) {
      continue;
    }

    const probability = (preRandomScores[i] ?? 0.01) / totalScore;
    const probabilityWithMargin = clamp(
      probability * (1 + houseMargin),
      0.0001,
      0.9999,
    );
    const decimalOdds = clamp(
      toTwoDecimals(1 / probabilityWithMargin),
      minDecimalOdds,
      maxDecimalOdds,
    );

    estimatedWinProbabilityBySnail[snail.name] = probability;
    decimalOddsBySnail[snail.name] = decimalOdds;
  }

  return { estimatedWinProbabilityBySnail, decimalOddsBySnail };
};

const initialSimulationModifierBySnail = (
  snails: ReadonlyArray<Snail>,
): Record<string, number> =>
  Object.fromEntries(snails.map((snail) => [snail.name, 0]));

const recomputePreBettingModel = (
  snapshot: MeetingSnapshot,
): MeetingSnapshot => {
  const { estimatedWinProbabilityBySnail, decimalOddsBySnail } =
    deriveProbabilitiesAndOdds(
      snapshot.snails,
      snapshot.courseProfile,
      snapshot.simulationModifierBySnail,
    );

  return {
    ...snapshot,
    estimatedWinProbabilityBySnail,
    decimalOddsBySnail,
  };
};

const rollOneToTen = (random: () => number): number =>
  Math.floor(clamp(random(), 0, 0.999999) * 10) + 1;

const auctionEnhancementSnailAttributes: ReadonlyArray<SnailAttributeName> = [
  "speed",
  "stamina",
  "acceleration",
  "agility",
  "temperament",
  "mudTolerance",
  "finishingAbility",
];

const randomAuctionEnhancementSnailAttribute = (
  random: () => number,
): SnailAttributeName => {
  const index = Math.floor(
    clamp(random(), 0, 0.999999) * auctionEnhancementSnailAttributes.length,
  );
  return (
    auctionEnhancementSnailAttributes[index] ??
    auctionEnhancementSnailAttributes[0] ??
    "speed"
  );
};

const resolveTieBreakWinner = (
  tiedSnailNames: ReadonlyArray<string>,
  random: () => number,
): string => {
  let tied = [...tiedSnailNames];

  while (true) {
    const rolls = tied.map((snailName) => ({
      snailName,
      roll: rollOneToTen(random),
    }));
    const highestRoll = Math.max(...rolls.map((entry) => entry.roll));
    const highestRollSnails = rolls
      .filter((entry) => entry.roll === highestRoll)
      .map((entry) => entry.snailName);

    if (highestRollSnails.length === 1) {
      return highestRollSnails[0] ?? tied[0] ?? "";
    }

    tied = highestRollSnails;
  }
};

const randomRaceEventByEffect: Readonly<Record<RandomRaceEventEffect, number>> =
  {
    surge: randomRaceEventModifierAmount,
    setback: -randomRaceEventModifierAmount,
  };

const randomRaceEventEffects: ReadonlyArray<RandomRaceEventEffect> = [
  "surge",
  "setback",
];

const maybeCreateRandomRaceEvent = (
  snapshot: MeetingSnapshot,
  random: () => number,
): RandomRaceEvent | null => {
  const occurrenceRoll = clamp(random(), 0, 1);
  const snailRoll = clamp(random(), 0, 0.999999);
  const effectRoll = clamp(random(), 0, 0.999999);

  if (
    occurrenceRoll >= randomRaceEventOccurrenceRate ||
    snapshot.snails.length === 0
  ) {
    return null;
  }

  const snailIndex = Math.floor(snailRoll * snapshot.snails.length);
  const snailName =
    snapshot.snails[snailIndex]?.name ?? snapshot.snails[0]?.name;
  if (!snailName) {
    return null;
  }

  const effectIndex = Math.floor(effectRoll * randomRaceEventEffects.length);
  const effect =
    randomRaceEventEffects[effectIndex] ?? randomRaceEventEffects[0] ?? "surge";

  return {
    raceNumber: snapshot.raceNumber,
    snailName,
    effect,
    modifier: randomRaceEventByEffect[effect],
  };
};

const findWinningSnail = (
  snapshot: MeetingSnapshot,
  random: () => number,
): {
  winningSnailName: string | null;
  randomRaceEvent: RandomRaceEvent | null;
} => {
  if (snapshot.snails.length === 0) {
    return { winningSnailName: null, randomRaceEvent: null };
  }

  const randomRaceEvent = maybeCreateRandomRaceEvent(snapshot, random);
  const randomRolls = snapshot.snails.map(() => clamp(random(), 0, 1));
  const simulationModifierBySnail =
    randomRaceEvent === null
      ? snapshot.simulationModifierBySnail
      : {
          ...snapshot.simulationModifierBySnail,
          [randomRaceEvent.snailName]:
            (snapshot.simulationModifierBySnail[randomRaceEvent.snailName] ??
              0) + randomRaceEvent.modifier,
        };

  const raceScores = snapshot.snails.map((snail, index) => {
    const preRandomScore = computePreRandomScore(
      snail,
      snapshot.courseProfile,
      simulationModifierBySnail,
    );
    const randomVariation =
      ((randomRolls[index] ?? 0.5) * 2 - 1) * randomVariationBound;
    const raceScore = preRandomScore * (1 + randomVariation);
    return {
      snailName: snail.name,
      raceScore,
    };
  });

  const highestRaceScore = Math.max(
    ...raceScores.map((entry) => entry.raceScore),
  );
  const topSnailNames = raceScores
    .filter((entry) => Math.abs(entry.raceScore - highestRaceScore) < 1e-9)
    .map((entry) => entry.snailName);

  if (topSnailNames.length === 1) {
    return {
      winningSnailName: topSnailNames[0] ?? null,
      randomRaceEvent,
    };
  }

  return {
    winningSnailName: resolveTieBreakWinner(topSnailNames, random),
    randomRaceEvent,
  };
};

const createInitialSnapshot = (): MeetingSnapshot => {
  const snails = createRaceField("Standard", 1);
  const simulationModifierBySnail = initialSimulationModifierBySnail(snails);
  const { estimatedWinProbabilityBySnail, decimalOddsBySnail } =
    deriveProbabilitiesAndOdds(
      snails,
      defaultCourseProfile,
      simulationModifierBySnail,
    );

  return {
    meetingName,
    meetingLengthPreset: "Standard",
    totalRaces: racesByPreset.Standard,
    raceNumber: 0,
    racePhase: "Pre-race",
    lifecycle: "Not started",
    snails,
    courseProfile: { ...defaultCourseProfile },
    simulationModifierBySnail,
    estimatedWinProbabilityBySnail,
    decimalOddsBySnail,
    lockedDecimalOddsBySnail: null,
    winningSnailName: null,
    currentRandomRaceEvent: null,
    randomRaceEvents: [],
    stableAuctionRaceNumbers: [...stableAuctionRacesByPreset.Standard],
    stableAuctionOutcomes: [],
    winningSlips: [],
    totalPaidOutByPlayer: {},
    statsSummaryByPlayer: [],
  };
};

const cloneSnapshot = (snapshot: MeetingSnapshot): MeetingSnapshot =>
  structuredClone(snapshot);

export const deriveStatsSummaryByPlayer = (
  winningSlips: ReadonlyArray<WinningSlip>,
  totalPaidOutByPlayer: Readonly<Record<string, number>>,
): Array<PlayerStatsSummaryEntry> => {
  const winningSlipCountByPlayer = winningSlips.reduce<Record<string, number>>(
    (counts, slip) => ({
      ...counts,
      [slip.playerName]: (counts[slip.playerName] ?? 0) + 1,
    }),
    {},
  );

  return Object.entries(totalPaidOutByPlayer)
    .map(([playerName, totalPaidOutGBP]) => ({
      playerName,
      totalPaidOutGBP,
      winningSlipCount: winningSlipCountByPlayer[playerName] ?? 0,
    }))
    .sort((a, b) => {
      if (b.totalPaidOutGBP !== a.totalPaidOutGBP) {
        return b.totalPaidOutGBP - a.totalPaidOutGBP;
      }

      if (b.winningSlipCount !== a.winningSlipCount) {
        return b.winningSlipCount - a.winningSlipCount;
      }

      return a.playerName.localeCompare(b.playerName);
    });
};

export const createMeetingEngine = (
  options: CreateMeetingEngineOptions = {},
): MeetingEngine => {
  const random = options.random ?? Math.random;
  let snapshot: MeetingSnapshot = createInitialSnapshot();

  return {
    createMeeting: ({ preset }) => {
      const snails = createRaceField(preset, 1);
      const simulationModifierBySnail = initialSimulationModifierBySnail(snails);
      const { estimatedWinProbabilityBySnail, decimalOddsBySnail } =
        deriveProbabilitiesAndOdds(
          snails,
          defaultCourseProfile,
          simulationModifierBySnail,
        );
      snapshot = {
        ...createInitialSnapshot(),
        meetingLengthPreset: preset,
        totalRaces: racesByPreset[preset],
        stableAuctionRaceNumbers: [...stableAuctionRacesByPreset[preset]],
        raceNumber: 1,
        lifecycle: "In progress",
        snails,
        simulationModifierBySnail,
        estimatedWinProbabilityBySnail,
        decimalOddsBySnail,
      };
    },
    advancePhase: () => {
      if (snapshot.lifecycle !== "In progress") {
        return;
      }

      if (snapshot.racePhase === "Complete") {
        return;
      }

      if (snapshot.racePhase === "Betting") {
        const shouldRunStableAuction =
          snapshot.stableAuctionRaceNumbers.includes(snapshot.raceNumber);
        snapshot = {
          ...snapshot,
          racePhase: shouldRunStableAuction ? "Auction" : "Running",
          lockedDecimalOddsBySnail: { ...snapshot.decimalOddsBySnail },
        };
        return;
      }

      if (snapshot.racePhase === "Auction") {
        const hasRecordedAuctionOutcomeForRace =
          snapshot.stableAuctionOutcomes.some(
            (outcome) => outcome.raceNumber === snapshot.raceNumber,
          );
        if (!hasRecordedAuctionOutcomeForRace) {
          return;
        }

        snapshot = {
          ...snapshot,
          racePhase: "Running",
        };
        return;
      }

      if (snapshot.racePhase === "Running") {
        const { winningSnailName, randomRaceEvent } = findWinningSnail(
          snapshot,
          random,
        );
        snapshot = {
          ...snapshot,
          racePhase: "Result",
          winningSnailName,
          currentRandomRaceEvent: randomRaceEvent,
          randomRaceEvents:
            randomRaceEvent === null
              ? snapshot.randomRaceEvents
              : [...snapshot.randomRaceEvents, randomRaceEvent],
        };
        return;
      }

      const currentIndex = raceFlow.indexOf(snapshot.racePhase);
      if (currentIndex === -1) {
        return;
      }

      const isLastRace = snapshot.raceNumber === snapshot.totalRaces;
      const isResultPhase = snapshot.racePhase === "Result";

      if (isResultPhase && isLastRace) {
        snapshot = {
          ...snapshot,
          racePhase: "Complete",
          lifecycle: "Complete",
        };
        return;
      }

      if (isResultPhase) {
        const nextRaceNumber = snapshot.raceNumber + 1;
        const snails = createRaceField(snapshot.meetingLengthPreset, nextRaceNumber);
        const simulationModifierBySnail = initialSimulationModifierBySnail(snails);
        const { estimatedWinProbabilityBySnail, decimalOddsBySnail } =
          deriveProbabilitiesAndOdds(
            snails,
            defaultCourseProfile,
            simulationModifierBySnail,
          );
        snapshot = {
          ...snapshot,
          raceNumber: nextRaceNumber,
          racePhase: "Pre-race",
          snails,
          courseProfile: { ...defaultCourseProfile },
          simulationModifierBySnail,
          estimatedWinProbabilityBySnail,
          decimalOddsBySnail,
          lockedDecimalOddsBySnail: null,
          winningSnailName: null,
          currentRandomRaceEvent: null,
        };
        return;
      }

      snapshot = {
        ...snapshot,
        racePhase: raceFlow[currentIndex + 1] ?? snapshot.racePhase,
      };
    },
    setSnailAttributes: ({ snailName, attributes }) => {
      const canSetAttributes =
        snapshot.lifecycle === "In progress" &&
        (snapshot.racePhase === "Pre-race" ||
          snapshot.racePhase === "Betting") &&
        areValidAttributes(attributes);

      if (!canSetAttributes) {
        return;
      }

      const snailExists = snapshot.snails.some(
        (snail) => snail.name === snailName,
      );
      if (!snailExists) {
        return;
      }

      snapshot = recomputePreBettingModel({
        ...snapshot,
        snails: snapshot.snails.map((snail) =>
          snail.name === snailName
            ? {
                ...snail,
                attributes: { ...attributes },
              }
            : snail,
        ),
      });
    },
    setCourseProfile: (courseProfile) => {
      const canSetCourseProfile =
        snapshot.lifecycle === "In progress" &&
        (snapshot.racePhase === "Pre-race" || snapshot.racePhase === "Betting");

      if (!canSetCourseProfile) {
        return;
      }

      snapshot = recomputePreBettingModel({
        ...snapshot,
        courseProfile: { ...courseProfile },
      });
    },
    setSimulationModifier: ({ snailName, modifier }) => {
      const canSetModifier =
        snapshot.lifecycle === "In progress" &&
        snapshot.racePhase === "Running";

      if (!canSetModifier) {
        return;
      }

      if (!snapshot.snails.some((snail) => snail.name === snailName)) {
        return;
      }

      snapshot = {
        ...snapshot,
        simulationModifierBySnail: {
          ...snapshot.simulationModifierBySnail,
          [snailName]: clamp(modifier, -1, 1),
        },
      };
    },
    recordStableAuctionOutcome: ({
      winnerPlayerName,
      winningBidGBP,
      selectedSnailName,
    }) => {
      const canRecordOutcome =
        snapshot.lifecycle === "In progress" &&
        snapshot.racePhase === "Auction" &&
        snapshot.stableAuctionRaceNumbers.includes(snapshot.raceNumber) &&
        !snapshot.stableAuctionOutcomes.some(
          (outcome) => outcome.raceNumber === snapshot.raceNumber,
        );
      if (!canRecordOutcome) {
        return false;
      }

      const allNullOutcome =
        winnerPlayerName === null &&
        winningBidGBP === null &&
        selectedSnailName === null;

      if (allNullOutcome) {
        snapshot = {
          ...snapshot,
          stableAuctionOutcomes: [
            ...snapshot.stableAuctionOutcomes,
            {
              raceNumber: snapshot.raceNumber,
              winnerPlayerName: null,
              winningBidGBP: null,
              selectedSnailName: null,
              enhancedAttribute: null,
              enhancementAmount: 0,
            },
          ],
        };
        return true;
      }

      const hasCompleteWinnerOutcome =
        winnerPlayerName !== null &&
        winningBidGBP !== null &&
        selectedSnailName !== null &&
        isValidWinningSlipPlayerName(winnerPlayerName) &&
        isValidAuctionBid(winningBidGBP) &&
        snapshot.snails.some((snail) => snail.name === selectedSnailName);
      if (!hasCompleteWinnerOutcome) {
        return false;
      }

      const enhancedAttribute = randomAuctionEnhancementSnailAttribute(random);
      const enhancementAmount = 2;
      snapshot = {
        ...snapshot,
        snails: snapshot.snails.map((snail) =>
          snail.name === selectedSnailName
            ? {
                ...snail,
                attributes: {
                  ...snail.attributes,
                  [enhancedAttribute]: clamp(
                    snail.attributes[enhancedAttribute] + enhancementAmount,
                    1,
                    10,
                  ),
                },
              }
            : snail,
        ),
        stableAuctionOutcomes: [
          ...snapshot.stableAuctionOutcomes,
          {
            raceNumber: snapshot.raceNumber,
            winnerPlayerName,
            winningBidGBP,
            selectedSnailName,
            enhancedAttribute,
            enhancementAmount,
          },
        ],
      };
      return true;
    },
    recordWinningSlip: ({ playerName, snailName, stakeGBP }) => {
      const winningSnailName = snapshot.winningSnailName;
      const lockedOdds = snapshot.lockedDecimalOddsBySnail;
      const canRecord =
        snapshot.racePhase === "Result" &&
        snapshot.lifecycle === "In progress" &&
        winningSnailName !== null &&
        lockedOdds !== null &&
        snailName === winningSnailName &&
        isValidWinningSlipStake(stakeGBP) &&
        isValidWinningSlipPlayerName(playerName);

      if (!canRecord) {
        return false;
      }

      const winningDecimalOdds = lockedOdds[winningSnailName];
      if (winningDecimalOdds === undefined) {
        return false;
      }

      const payoutGBP = Math.round(stakeGBP * winningDecimalOdds);
      const slip: WinningSlip = {
        raceNumber: snapshot.raceNumber,
        playerName,
        snailName,
        stakeGBP,
        decimalOdds: winningDecimalOdds,
        payoutGBP,
      };
      const winningSlips = [...snapshot.winningSlips, slip];
      const totalPaidOutByPlayer = {
        ...snapshot.totalPaidOutByPlayer,
        [playerName]: (snapshot.totalPaidOutByPlayer[playerName] ?? 0) + payoutGBP,
      };

      snapshot = {
        ...snapshot,
        winningSlips,
        totalPaidOutByPlayer,
        statsSummaryByPlayer: deriveStatsSummaryByPlayer(
          winningSlips,
          totalPaidOutByPlayer,
        ),
      };

      return true;
    },
    getSnapshot: () => cloneSnapshot(snapshot),
  };
};
