export interface MeetingEngine {
  createMeeting(input: CreateMeetingInput): void;
  advancePhase(): void;
  setHorseAttributes(input: SetHorseAttributesInput): void;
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
  | "Pre-race"
  | "Betting"
  | "Auction"
  | "Running"
  | "Result"
  | "Complete";
export type MeetingLifecycle = "Not started" | "In progress" | "Complete";
export type HorseAttributeName = keyof HorseAttributes;

export interface HorseAttributes {
  speed: number;
  stamina: number;
  acceleration: number;
  agility: number;
  temperament: number;
  mudTolerance: number;
  finishingAbility: number;
}

export interface Horse {
  name: string;
  attributes: HorseAttributes;
}

export type GroundCondition = "firm" | "good" | "soft" | "heavy" | "muddy";
export type DistanceProfile = "sprint" | "standard" | "endurance";
export type BendSeverity = "low" | "medium" | "high";

export interface CourseProfile {
  ground: GroundCondition;
  distanceProfile: DistanceProfile;
  bendSeverity: BendSeverity;
}

export interface SetHorseAttributesInput {
  horseName: string;
  attributes: HorseAttributes;
}

export interface SetSimulationModifierInput {
  horseName: string;
  modifier: number;
}

export interface RecordWinningSlipInput {
  playerName: string;
  horseName: string;
  stakeGBP: number;
}

export interface RecordStableAuctionOutcomeInput {
  winnerPlayerName: string | null;
  winningBidGBP: number | null;
  selectedHorseName: string | null;
}

export interface StableAuctionOutcome {
  raceNumber: number;
  winnerPlayerName: string | null;
  winningBidGBP: number | null;
  selectedHorseName: string | null;
  enhancedAttribute: HorseAttributeName | null;
  enhancementAmount: number;
}

export type RandomRaceEventEffect = "surge" | "setback";

export interface RandomRaceEvent {
  raceNumber: number;
  horseName: string;
  effect: RandomRaceEventEffect;
  modifier: number;
}

export interface WinningSlip {
  raceNumber: number;
  playerName: string;
  horseName: string;
  stakeGBP: number;
  decimalOdds: number;
  payoutGBP: number;
}

export interface MeetingSnapshot {
  meetingName: string;
  meetingLengthPreset: MeetingLengthPreset;
  totalRaces: number;
  raceNumber: number;
  racePhase: RacePhase;
  lifecycle: MeetingLifecycle;
  horses: ReadonlyArray<Horse>;
  courseProfile: CourseProfile;
  simulationModifierByHorse: Readonly<Record<string, number>>;
  estimatedWinProbabilityByHorse: Readonly<Record<string, number>>;
  decimalOddsByHorse: Readonly<Record<string, number>>;
  lockedDecimalOddsByHorse: Readonly<Record<string, number>> | null;
  winningHorseName: string | null;
  currentRandomRaceEvent: RandomRaceEvent | null;
  randomRaceEvents: ReadonlyArray<RandomRaceEvent>;
  stableAuctionRaceNumbers: ReadonlyArray<number>;
  stableAuctionOutcomes: ReadonlyArray<StableAuctionOutcome>;
  winningSlips: ReadonlyArray<WinningSlip>;
  totalPaidOutByPlayer: Readonly<Record<string, number>>;
}

const racesByPreset: Record<MeetingLengthPreset, number> = {
  Short: 6,
  Standard: 10,
  Long: 14,
};

const stableAuctionRacesByPreset: Readonly<Record<MeetingLengthPreset, ReadonlyArray<number>>> =
  {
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

const defaultHorses: ReadonlyArray<Horse> = [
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
];

const cloneHorses = (): Array<Horse> =>
  defaultHorses.map((horse) => ({
    name: horse.name,
    attributes: { ...horse.attributes },
  }));

const clamp = (value: number, minimum: number, maximum: number): number =>
  Math.min(maximum, Math.max(minimum, value));

const toTwoDecimals = (value: number): number => Math.round(value * 100) / 100;

const average = (values: ReadonlyArray<number>): number =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

const asUnit = (value: number): number => clamp(value, 1, 10) / 10;

const isValidAttributeValue = (value: number): boolean =>
  Number.isInteger(value) && value >= 1 && value <= 10;

const areValidAttributes = (attributes: HorseAttributes): boolean =>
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

const computeBaseAbility = (attributes: HorseAttributes): number =>
  asUnit(attributes.speed) * 0.2 +
  asUnit(attributes.stamina) * 0.2 +
  asUnit(attributes.acceleration) * 0.15 +
  asUnit(attributes.agility) * 0.15 +
  asUnit(attributes.temperament) * 0.1 +
  asUnit(attributes.mudTolerance) * 0.1 +
  asUnit(attributes.finishingAbility) * 0.1;

const computeGroundSuitability = (
  attributes: HorseAttributes,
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
  attributes: HorseAttributes,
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
  attributes: HorseAttributes,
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
  attributes: HorseAttributes,
  courseProfile: CourseProfile,
): number =>
  average([
    computeGroundSuitability(attributes, courseProfile.ground),
    computeDistanceSuitability(attributes, courseProfile.distanceProfile),
    computeBendSuitability(attributes, courseProfile.bendSeverity),
  ]);

const computePreRandomScore = (
  horse: Horse,
  courseProfile: CourseProfile,
  simulationModifierByHorse: Readonly<Record<string, number>>,
): number => {
  const baseAbility = computeBaseAbility(horse.attributes);
  const courseSuitability = computeCourseSuitability(horse.attributes, courseProfile);
  const activeModifier = clamp(simulationModifierByHorse[horse.name] ?? 0, -1, 1);

  const score =
    baseAbility * 0.7 + courseSuitability * 0.2 + activeModifier * 0.1;
  return clamp(score, 0.01, 1);
};

const deriveProbabilitiesAndOdds = (
  horses: ReadonlyArray<Horse>,
  courseProfile: CourseProfile,
  simulationModifierByHorse: Readonly<Record<string, number>>,
): {
  estimatedWinProbabilityByHorse: Record<string, number>;
  decimalOddsByHorse: Record<string, number>;
} => {
  const preRandomScores = horses.map((horse) =>
    computePreRandomScore(horse, courseProfile, simulationModifierByHorse),
  );
  const totalScore = preRandomScores.reduce((sum, score) => sum + score, 0);

  const estimatedWinProbabilityByHorse: Record<string, number> = {};
  const decimalOddsByHorse: Record<string, number> = {};

  for (let i = 0; i < horses.length; i += 1) {
    const horse = horses[i];
    if (!horse) {
      continue;
    }

    const probability = (preRandomScores[i] ?? 0.01) / totalScore;
    const probabilityWithMargin = clamp(probability * (1 + houseMargin), 0.0001, 0.9999);
    const decimalOdds = clamp(
      toTwoDecimals(1 / probabilityWithMargin),
      minDecimalOdds,
      maxDecimalOdds,
    );

    estimatedWinProbabilityByHorse[horse.name] = probability;
    decimalOddsByHorse[horse.name] = decimalOdds;
  }

  return { estimatedWinProbabilityByHorse, decimalOddsByHorse };
};

const initialSimulationModifierByHorse = (
  horses: ReadonlyArray<Horse>,
): Record<string, number> =>
  Object.fromEntries(horses.map((horse) => [horse.name, 0]));

const recomputePreBettingModel = (snapshot: MeetingSnapshot): MeetingSnapshot => {
  const { estimatedWinProbabilityByHorse, decimalOddsByHorse } = deriveProbabilitiesAndOdds(
    snapshot.horses,
    snapshot.courseProfile,
    snapshot.simulationModifierByHorse,
  );

  return {
    ...snapshot,
    estimatedWinProbabilityByHorse,
    decimalOddsByHorse,
  };
};

const rollOneToTen = (random: () => number): number =>
  Math.floor(clamp(random(), 0, 0.999999) * 10) + 1;

const auctionEnhancementAttributes: ReadonlyArray<HorseAttributeName> = [
  "speed",
  "stamina",
  "acceleration",
  "agility",
  "temperament",
  "mudTolerance",
  "finishingAbility",
];

const randomAuctionEnhancementAttribute = (
  random: () => number,
): HorseAttributeName => {
  const index = Math.floor(
    clamp(random(), 0, 0.999999) * auctionEnhancementAttributes.length,
  );
  return (
    auctionEnhancementAttributes[index] ?? auctionEnhancementAttributes[0] ?? "speed"
  );
};

const resolveTieBreakWinner = (
  tiedHorseNames: ReadonlyArray<string>,
  random: () => number,
): string => {
  let tied = [...tiedHorseNames];

  while (true) {
    const rolls = tied.map((horseName) => ({
      horseName,
      roll: rollOneToTen(random),
    }));
    const highestRoll = Math.max(...rolls.map((entry) => entry.roll));
    const highestRollHorses = rolls
      .filter((entry) => entry.roll === highestRoll)
      .map((entry) => entry.horseName);

    if (highestRollHorses.length === 1) {
      return highestRollHorses[0] ?? tied[0] ?? "";
    }

    tied = highestRollHorses;
  }
};

const randomRaceEventByEffect: Readonly<Record<RandomRaceEventEffect, number>> = {
  surge: randomRaceEventModifierAmount,
  setback: -randomRaceEventModifierAmount,
};

const randomRaceEventEffects: ReadonlyArray<RandomRaceEventEffect> = [
  "surge",
  "setback",
];

const maybeCreateRandomRaceEventFromRolls = (
  snapshot: MeetingSnapshot,
  randomRolls: ReadonlyArray<number>,
): RandomRaceEvent | null => {
  const occurrenceRoll = clamp(randomRolls[0] ?? 1, 0, 1);
  const horseRoll = clamp(randomRolls[1] ?? occurrenceRoll, 0, 0.999999);
  const effectRoll = clamp(randomRolls[2] ?? horseRoll, 0, 0.999999);

  if (occurrenceRoll >= randomRaceEventOccurrenceRate || snapshot.horses.length === 0) {
    return null;
  }

  const horseIndex = Math.floor(horseRoll * snapshot.horses.length);
  const horseName = snapshot.horses[horseIndex]?.name ?? snapshot.horses[0]?.name;
  if (!horseName) {
    return null;
  }

  const effectIndex = Math.floor(effectRoll * randomRaceEventEffects.length);
  const effect = randomRaceEventEffects[effectIndex] ?? randomRaceEventEffects[0] ?? "surge";

  return {
    raceNumber: snapshot.raceNumber,
    horseName,
    effect,
    modifier: randomRaceEventByEffect[effect],
  };
};

const findWinningHorse = (
  snapshot: MeetingSnapshot,
  random: () => number,
): { winningHorseName: string | null; randomRaceEvent: RandomRaceEvent | null } => {
  if (snapshot.horses.length === 0) {
    return { winningHorseName: null, randomRaceEvent: null };
  }

  const randomRolls = snapshot.horses.map(() => clamp(random(), 0, 1));
  const randomRaceEvent = maybeCreateRandomRaceEventFromRolls(snapshot, randomRolls);
  const simulationModifierByHorse =
    randomRaceEvent === null
      ? snapshot.simulationModifierByHorse
      : {
          ...snapshot.simulationModifierByHorse,
          [randomRaceEvent.horseName]:
            (snapshot.simulationModifierByHorse[randomRaceEvent.horseName] ?? 0) +
            randomRaceEvent.modifier,
        };

  const raceScores = snapshot.horses.map((horse, index) => {
    const preRandomScore = computePreRandomScore(
      horse,
      snapshot.courseProfile,
      simulationModifierByHorse,
    );
    const randomVariation = ((randomRolls[index] ?? 0.5) * 2 - 1) * randomVariationBound;
    const raceScore = preRandomScore * (1 + randomVariation);
    return {
      horseName: horse.name,
      raceScore,
    };
  });

  const highestRaceScore = Math.max(...raceScores.map((entry) => entry.raceScore));
  const topHorseNames = raceScores
    .filter((entry) => Math.abs(entry.raceScore - highestRaceScore) < 1e-9)
    .map((entry) => entry.horseName);

  if (topHorseNames.length === 1) {
    return {
      winningHorseName: topHorseNames[0] ?? null,
      randomRaceEvent,
    };
  }

  return {
    winningHorseName: resolveTieBreakWinner(topHorseNames, random),
    randomRaceEvent,
  };
};

const createInitialSnapshot = (): MeetingSnapshot => {
  const horses = cloneHorses();
  const simulationModifierByHorse = initialSimulationModifierByHorse(horses);
  const { estimatedWinProbabilityByHorse, decimalOddsByHorse } = deriveProbabilitiesAndOdds(
    horses,
    defaultCourseProfile,
    simulationModifierByHorse,
  );

  return {
    meetingName,
    meetingLengthPreset: "Standard",
    totalRaces: racesByPreset.Standard,
    raceNumber: 0,
    racePhase: "Pre-race",
    lifecycle: "Not started",
    horses,
    courseProfile: { ...defaultCourseProfile },
    simulationModifierByHorse,
    estimatedWinProbabilityByHorse,
    decimalOddsByHorse,
    lockedDecimalOddsByHorse: null,
    winningHorseName: null,
    currentRandomRaceEvent: null,
    randomRaceEvents: [],
    stableAuctionRaceNumbers: [...stableAuctionRacesByPreset.Standard],
    stableAuctionOutcomes: [],
    winningSlips: [],
    totalPaidOutByPlayer: {},
  };
};

const cloneSnapshot = (snapshot: MeetingSnapshot): MeetingSnapshot =>
  structuredClone(snapshot);

export const createMeetingEngine = (
  options: CreateMeetingEngineOptions = {},
): MeetingEngine => {
  const random = options.random ?? Math.random;
  let snapshot: MeetingSnapshot = createInitialSnapshot();

  return {
    createMeeting: ({ preset }) => {
      snapshot = {
        ...createInitialSnapshot(),
        meetingLengthPreset: preset,
        totalRaces: racesByPreset[preset],
        stableAuctionRaceNumbers: [...stableAuctionRacesByPreset[preset]],
        raceNumber: 1,
        lifecycle: "In progress",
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
        const shouldRunStableAuction = snapshot.stableAuctionRaceNumbers.includes(
          snapshot.raceNumber,
        );
        snapshot = {
          ...snapshot,
          racePhase: shouldRunStableAuction ? "Auction" : "Running",
          lockedDecimalOddsByHorse: { ...snapshot.decimalOddsByHorse },
        };
        return;
      }

      if (snapshot.racePhase === "Auction") {
        const hasRecordedAuctionOutcomeForRace = snapshot.stableAuctionOutcomes.some(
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
        const { winningHorseName, randomRaceEvent } = findWinningHorse(snapshot, random);
        snapshot = {
          ...snapshot,
          racePhase: "Result",
          winningHorseName,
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
        const nextRaceSnapshot = createInitialSnapshot();
        snapshot = {
          ...snapshot,
          raceNumber: snapshot.raceNumber + 1,
          racePhase: "Pre-race",
          horses: nextRaceSnapshot.horses,
          courseProfile: nextRaceSnapshot.courseProfile,
          simulationModifierByHorse: nextRaceSnapshot.simulationModifierByHorse,
          estimatedWinProbabilityByHorse: nextRaceSnapshot.estimatedWinProbabilityByHorse,
          decimalOddsByHorse: nextRaceSnapshot.decimalOddsByHorse,
          lockedDecimalOddsByHorse: null,
          winningHorseName: null,
          currentRandomRaceEvent: null,
        };
        return;
      }

      snapshot = {
        ...snapshot,
        racePhase: raceFlow[currentIndex + 1] ?? snapshot.racePhase,
      };
    },
    setHorseAttributes: ({ horseName, attributes }) => {
      const canSetAttributes =
        snapshot.lifecycle === "In progress" &&
        (snapshot.racePhase === "Pre-race" || snapshot.racePhase === "Betting") &&
        areValidAttributes(attributes);

      if (!canSetAttributes) {
        return;
      }

      const horseExists = snapshot.horses.some((horse) => horse.name === horseName);
      if (!horseExists) {
        return;
      }

      snapshot = recomputePreBettingModel({
        ...snapshot,
        horses: snapshot.horses.map((horse) =>
          horse.name === horseName
            ? {
                ...horse,
                attributes: { ...attributes },
              }
            : horse,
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
    setSimulationModifier: ({ horseName, modifier }) => {
      const canSetModifier =
        snapshot.lifecycle === "In progress" &&
        snapshot.racePhase === "Running";

      if (!canSetModifier) {
        return;
      }

      if (!snapshot.horses.some((horse) => horse.name === horseName)) {
        return;
      }

      snapshot = {
        ...snapshot,
        simulationModifierByHorse: {
          ...snapshot.simulationModifierByHorse,
          [horseName]: clamp(modifier, -1, 1),
        },
      };
    },
    recordStableAuctionOutcome: ({
      winnerPlayerName,
      winningBidGBP,
      selectedHorseName,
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
        selectedHorseName === null;

      if (allNullOutcome) {
        snapshot = {
          ...snapshot,
          stableAuctionOutcomes: [
            ...snapshot.stableAuctionOutcomes,
            {
              raceNumber: snapshot.raceNumber,
              winnerPlayerName: null,
              winningBidGBP: null,
              selectedHorseName: null,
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
        selectedHorseName !== null &&
        isValidWinningSlipPlayerName(winnerPlayerName) &&
        isValidAuctionBid(winningBidGBP) &&
        snapshot.horses.some((horse) => horse.name === selectedHorseName);
      if (!hasCompleteWinnerOutcome) {
        return false;
      }

      const enhancedAttribute = randomAuctionEnhancementAttribute(random);
      const enhancementAmount = 2;
      snapshot = {
        ...snapshot,
        horses: snapshot.horses.map((horse) =>
          horse.name === selectedHorseName
            ? {
                ...horse,
                attributes: {
                  ...horse.attributes,
                  [enhancedAttribute]: clamp(
                    horse.attributes[enhancedAttribute] + enhancementAmount,
                    1,
                    10,
                  ),
                },
              }
            : horse,
        ),
        stableAuctionOutcomes: [
          ...snapshot.stableAuctionOutcomes,
          {
            raceNumber: snapshot.raceNumber,
            winnerPlayerName,
            winningBidGBP,
            selectedHorseName,
            enhancedAttribute,
            enhancementAmount,
          },
        ],
      };
      return true;
    },
    recordWinningSlip: ({ playerName, horseName, stakeGBP }) => {
      const winningHorseName = snapshot.winningHorseName;
      const lockedOdds = snapshot.lockedDecimalOddsByHorse;
      const canRecord =
        snapshot.racePhase === "Result" &&
        snapshot.lifecycle === "In progress" &&
        winningHorseName !== null &&
        lockedOdds !== null &&
        horseName === winningHorseName &&
        isValidWinningSlipStake(stakeGBP) &&
        isValidWinningSlipPlayerName(playerName);

      if (!canRecord) {
        return false;
      }

      const winningDecimalOdds = lockedOdds[winningHorseName];
      if (winningDecimalOdds === undefined) {
        return false;
      }

      const payoutGBP = Math.round(stakeGBP * winningDecimalOdds);
      const slip: WinningSlip = {
        raceNumber: snapshot.raceNumber,
        playerName,
        horseName,
        stakeGBP,
        decimalOdds: winningDecimalOdds,
        payoutGBP,
      };

      snapshot = {
        ...snapshot,
        winningSlips: [...snapshot.winningSlips, slip],
        totalPaidOutByPlayer: {
          ...snapshot.totalPaidOutByPlayer,
          [playerName]:
            (snapshot.totalPaidOutByPlayer[playerName] ?? 0) + payoutGBP,
        },
      };

      return true;
    },
    getSnapshot: () => cloneSnapshot(snapshot),
  };
};
