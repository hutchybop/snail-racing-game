import { describe, expect, it } from "vitest";
import {
  createMeetingEngine,
  deriveStatsSummaryByPlayer,
} from "../../src/domain/meeting-engine/meetingEngine";

const createSequenceRandom = (...values: number[]): (() => number) => {
  const queue = [...values];
  return () => {
    const value = queue.shift();
    if (value === undefined) {
      throw new Error("Deterministic random sequence exhausted");
    }
    return value;
  };
};

const createSeededRandom = (seed: number): (() => number) => {
  let current = seed >>> 0;
  return () => {
    current = (current * 1664525 + 1013904223) >>> 0;
    return current / 4294967296;
  };
};

const advanceMeetingToComplete = (
  engine: ReturnType<typeof createMeetingEngine>,
): void => {
  for (let i = 0; i < 200; i += 1) {
    const snapshot = engine.getSnapshot();
    if (snapshot.lifecycle === "Complete") {
      return;
    }

    if (snapshot.racePhase === "Auction") {
      engine.recordStableAuctionOutcome({
        winnerPlayerName: null,
        winningBidGBP: null,
        selectedSnailName: null,
      });
    }

    engine.advancePhase();
  }

  throw new Error("Meeting did not complete within guard limit");
};

describe("Meeting engine", () => {
  it("creates a Meeting with the selected preset", () => {
    const engine = createMeetingEngine();

    engine.createMeeting({ preset: "Short" });

    expect(engine.getSnapshot()).toMatchObject({
      meetingLengthPreset: "Short",
      totalRaces: 6,
      raceNumber: 1,
      racePhase: "Pre-race",
      lifecycle: "In progress",
    });
  });

  it("advances race phases manually and never auto-advances", () => {
    const engine = createMeetingEngine();
    engine.createMeeting({ preset: "Standard" });

    expect(engine.getSnapshot().racePhase).toBe("Pre-race");
    engine.advancePhase();
    expect(engine.getSnapshot().racePhase).toBe("Betting");
    engine.advancePhase();
    expect(engine.getSnapshot().racePhase).toBe("Running");
    engine.advancePhase();
    expect(engine.getSnapshot().racePhase).toBe("Result");
    expect(engine.getSnapshot().raceNumber).toBe(1);
  });

  it("moves to the next race after result and completes the Meeting at the end", () => {
    const engine = createMeetingEngine();
    engine.createMeeting({ preset: "Short" });

    for (let i = 0; i < 3; i += 1) {
      engine.advancePhase();
    }
    engine.advancePhase();

    expect(engine.getSnapshot().raceNumber).toBe(2);
    expect(engine.getSnapshot().racePhase).toBe("Pre-race");

    advanceMeetingToComplete(engine);

    expect(engine.getSnapshot()).toMatchObject({
      raceNumber: 6,
      racePhase: "Complete",
      lifecycle: "Complete",
    });
  });

  it("derives decimal odds from simulation inputs and locks them at betting close", () => {
    const engine = createMeetingEngine();
    engine.createMeeting({ preset: "Short" });

    const beforeChanges = engine.getSnapshot().decimalOddsBySnail;
    engine.setSnailAttributes({
      snailName: "Steady Shell",
      attributes: {
        speed: 10,
        stamina: 8,
        acceleration: 9,
        agility: 8,
        temperament: 8,
        mudTolerance: 5,
        finishingAbility: 9,
      },
    });
    const afterChanges = engine.getSnapshot().decimalOddsBySnail;

    expect(afterChanges["Steady Shell"]).not.toBe(
      beforeChanges["Steady Shell"],
    );

    engine.advancePhase();
    engine.advancePhase();
    const lockedAtClose = engine.getSnapshot().lockedDecimalOddsBySnail;
    expect(lockedAtClose).not.toBeNull();

    engine.setSimulationModifier({ snailName: "Steady Shell", modifier: -0.9 });
    expect(engine.getSnapshot().lockedDecimalOddsBySnail).toEqual(
      lockedAtClose,
    );
  });

  it("uses simulation race scores to determine winners instead of deterministic favorite selection", () => {
    const engine = createMeetingEngine({
      random: createSequenceRandom(0.5, 0.5, 0.5, 0.5, 0.5, 0.5),
    });
    engine.createMeeting({ preset: "Short" });

    engine.setSnailAttributes({
      snailName: "Steady Shell",
      attributes: {
        speed: 8,
        stamina: 8,
        acceleration: 8,
        agility: 8,
        temperament: 8,
        mudTolerance: 8,
        finishingAbility: 8,
      },
    });
    engine.setSnailAttributes({
      snailName: "Rapid Trail",
      attributes: {
        speed: 7,
        stamina: 7,
        acceleration: 7,
        agility: 7,
        temperament: 7,
        mudTolerance: 7,
        finishingAbility: 7,
      },
    });

    engine.advancePhase();
    engine.advancePhase();
    const lockedFavorite = engine.getSnapshot().lockedDecimalOddsBySnail;
    expect(lockedFavorite).not.toBeNull();
    expect(lockedFavorite?.["Steady Shell"]).toBeLessThan(
      lockedFavorite?.["Rapid Trail"] ?? Number.POSITIVE_INFINITY,
    );

    engine.setSimulationModifier({ snailName: "Steady Shell", modifier: -1 });
    engine.setSimulationModifier({ snailName: "Rapid Trail", modifier: 1 });
    engine.advancePhase();

    expect(engine.getSnapshot().winningSnailName).toBe("Rapid Trail");
  });

  it("supports deterministic seam tests through injected seeded randomness", () => {
    const randomA = createSequenceRandom(0.12, 0.91, 0.33, 0.12, 0.91, 0.33);
    const randomB = createSequenceRandom(0.12, 0.91, 0.33, 0.12, 0.91, 0.33);
    const engineA = createMeetingEngine({ random: randomA });
    const engineB = createMeetingEngine({ random: randomB });

    engineA.createMeeting({ preset: "Short" });
    engineB.createMeeting({ preset: "Short" });

    engineA.advancePhase();
    engineA.advancePhase();
    engineA.advancePhase();

    engineB.advancePhase();
    engineB.advancePhase();
    engineB.advancePhase();

    expect(engineA.getSnapshot().winningSnailName).toBe(
      engineB.getSnapshot().winningSnailName,
    );
  });

  it("fails fast when deterministic random sequence is exhausted", () => {
    const engine = createMeetingEngine({
      random: createSequenceRandom(0.5, 0.5),
    });
    engine.createMeeting({ preset: "Short" });
    engine.advancePhase();
    engine.advancePhase();

    expect(() => engine.advancePhase()).toThrow(
      "Deterministic random sequence exhausted",
    );
  });

  it("rejects simulation modifiers before running phase", () => {
    const engine = createMeetingEngine();
    engine.createMeeting({ preset: "Short" });

    const preRaceSnapshot = engine.getSnapshot();
    const preRaceOdds = preRaceSnapshot.decimalOddsBySnail["Steady Shell"];
    engine.setSimulationModifier({ snailName: "Steady Shell", modifier: 1 });
    const afterPreRaceAttempt = engine.getSnapshot();
    expect(afterPreRaceAttempt.simulationModifierBySnail["Steady Shell"]).toBe(
      0,
    );
    expect(afterPreRaceAttempt.decimalOddsBySnail["Steady Shell"]).toBe(
      preRaceOdds,
    );

    engine.advancePhase();
    const bettingSnapshot = engine.getSnapshot();
    const bettingOdds = bettingSnapshot.decimalOddsBySnail["Steady Shell"];
    engine.setSimulationModifier({ snailName: "Steady Shell", modifier: -1 });
    const afterBettingAttempt = engine.getSnapshot();
    expect(afterBettingAttempt.simulationModifierBySnail["Steady Shell"]).toBe(
      0,
    );
    expect(afterBettingAttempt.decimalOddsBySnail["Steady Shell"]).toBe(
      bettingOdds,
    );
  });

  it("rerolls tie-break rolls until one unique highest roll is produced", () => {
    const engine = createMeetingEngine({
      random: createSequenceRandom(
        0.9,
        0.5,
        0.5,
        0.4,
        0.4,
        0.2,
        0.4,
        0.4,
        0.2,
        0.8,
      ),
    });
    engine.createMeeting({ preset: "Short" });

    const tieAttributes = {
      speed: 6,
      stamina: 6,
      acceleration: 6,
      agility: 6,
      temperament: 6,
      mudTolerance: 6,
      finishingAbility: 6,
    };
    engine.setSnailAttributes({
      snailName: "Steady Shell",
      attributes: tieAttributes,
    });
    engine.setSnailAttributes({
      snailName: "Rapid Trail",
      attributes: tieAttributes,
    });
    engine.setSnailAttributes({
      snailName: "Moon Glide",
      attributes: {
        speed: 3,
        stamina: 3,
        acceleration: 3,
        agility: 3,
        temperament: 3,
        mudTolerance: 3,
        finishingAbility: 3,
      },
    });

    engine.advancePhase();
    engine.advancePhase();
    engine.advancePhase();

    expect(engine.getSnapshot().winningSnailName).toBe("Rapid Trail");
  });

  it("uses locked odds for rounded GBP payout and updates total paid out", () => {
    const engine = createMeetingEngine({
      random: createSequenceRandom(0.5, 0.5, 0.5, 0.5, 0.5, 0.5),
    });
    engine.createMeeting({ preset: "Short" });

    engine.advancePhase();
    engine.advancePhase();
    const lockedOdds = engine.getSnapshot().lockedDecimalOddsBySnail;
    expect(lockedOdds).not.toBeNull();

    engine.advancePhase();
    const winner = engine.getSnapshot().winningSnailName;
    expect(winner).not.toBeNull();

    const wasRecorded = engine.recordWinningSlip({
      playerName: "Alex",
      snailName: winner ?? "",
      stakeGBP: 5,
    });

    const winningOdds = lockedOdds?.[winner ?? ""] ?? 0;
    const expectedPayout = Math.round(5 * winningOdds);
    expect(wasRecorded).toBe(true);
    expect(engine.getSnapshot().winningSlips[0]?.payoutGBP).toBe(
      expectedPayout,
    );
    expect(engine.getSnapshot().totalPaidOutByPlayer["Alex"]).toBe(
      expectedPayout,
    );
  });

  it("does not record losing bets; only winning slips are captured", () => {
    const engine = createMeetingEngine({
      random: createSequenceRandom(0.5, 0.5, 0.5, 0.5, 0.5, 0.5),
    });
    engine.createMeeting({ preset: "Short" });
    engine.advancePhase();
    engine.advancePhase();
    engine.advancePhase();

    const winner = engine.getSnapshot().winningSnailName;
    expect(winner).not.toBeNull();
    const losingSnail = engine
      .getSnapshot()
      .snails.find((snail) => snail.name !== winner)?.name;
    expect(losingSnail).toBeDefined();

    const losingRecorded = engine.recordWinningSlip({
      playerName: "Sam",
      snailName: losingSnail ?? "",
      stakeGBP: 10,
    });
    const winningRecorded = engine.recordWinningSlip({
      playerName: "Sam",
      snailName: winner ?? "",
      stakeGBP: 10,
    });

    expect(losingRecorded).toBe(false);
    expect(winningRecorded).toBe(true);
    expect(engine.getSnapshot().winningSlips).toHaveLength(1);
    expect(engine.getSnapshot().winningSlips[0]?.snailName).toBe(winner);
  });

  it("builds end-of-meeting stats summary ordered by total paid out then winning-slip count", () => {
    expect(
      deriveStatsSummaryByPlayer(
        [
          {
            raceNumber: 1,
            playerName: "Alex",
            snailName: "Steady Shell",
            stakeGBP: 10,
            decimalOdds: 2,
            payoutGBP: 20,
          },
          {
            raceNumber: 1,
            playerName: "Sam",
            snailName: "Steady Shell",
            stakeGBP: 5,
            decimalOdds: 2,
            payoutGBP: 10,
          },
          {
            raceNumber: 2,
            playerName: "Sam",
            snailName: "Rapid Trail",
            stakeGBP: 5,
            decimalOdds: 2,
            payoutGBP: 10,
          },
          {
            raceNumber: 2,
            playerName: "Pat",
            snailName: "Rapid Trail",
            stakeGBP: 5,
            decimalOdds: 2,
            payoutGBP: 10,
          },
        ],
        {
          Alex: 20,
          Sam: 20,
          Pat: 10,
        },
      ),
    ).toEqual([
      {
        playerName: "Sam",
        totalPaidOutGBP: 20,
        winningSlipCount: 2,
      },
      {
        playerName: "Alex",
        totalPaidOutGBP: 20,
        winningSlipCount: 1,
      },
      {
        playerName: "Pat",
        totalPaidOutGBP: 10,
        winningSlipCount: 1,
      },
    ]);

    const engine = createMeetingEngine({
      random: createSequenceRandom(0.5, 0.5, 0.5, 0.5, 0.5, 0.5),
    });
    engine.createMeeting({ preset: "Short" });
    engine.advancePhase();
    engine.advancePhase();
    engine.advancePhase();

    const winner = engine.getSnapshot().winningSnailName;
    expect(winner).not.toBeNull();

    const alexFirst = engine.recordWinningSlip({
      playerName: "Alex",
      snailName: winner ?? "",
      stakeGBP: 10,
    });
    const samFirst = engine.recordWinningSlip({
      playerName: "Sam",
      snailName: winner ?? "",
      stakeGBP: 5,
    });
    const samSecond = engine.recordWinningSlip({
      playerName: "Sam",
      snailName: winner ?? "",
      stakeGBP: 5,
    });

    expect(alexFirst).toBe(true);
    expect(samFirst).toBe(true);
    expect(samSecond).toBe(true);
    const summary = engine.getSnapshot().statsSummaryByPlayer;
    expect(summary).toHaveLength(2);
    expect(summary[0]?.totalPaidOutGBP).toBeGreaterThanOrEqual(
      summary[1]?.totalPaidOutGBP ?? Number.POSITIVE_INFINITY,
    );
  });

  it("rejects malformed stake values without mutating settlement state", () => {
    const engine = createMeetingEngine({
      random: createSequenceRandom(0.5, 0.5, 0.5, 0.5, 0.5, 0.5),
    });
    engine.createMeeting({ preset: "Short" });
    engine.advancePhase();
    engine.advancePhase();
    engine.advancePhase();

    const winner = engine.getSnapshot().winningSnailName;
    expect(winner).not.toBeNull();
    const beforeInvalidSettlement = engine.getSnapshot();

    const infinityStakeRecorded = engine.recordWinningSlip({
      playerName: "Alex",
      snailName: winner ?? "",
      stakeGBP: Number.POSITIVE_INFINITY,
    });
    const negativeInfinityStakeRecorded = engine.recordWinningSlip({
      playerName: "Alex",
      snailName: winner ?? "",
      stakeGBP: Number.NEGATIVE_INFINITY,
    });
    const nanStakeRecorded = engine.recordWinningSlip({
      playerName: "Alex",
      snailName: winner ?? "",
      stakeGBP: Number.NaN,
    });

    expect(infinityStakeRecorded).toBe(false);
    expect(negativeInfinityStakeRecorded).toBe(false);
    expect(nanStakeRecorded).toBe(false);
    expect(engine.getSnapshot()).toEqual(beforeInvalidSettlement);
  });

  it("rejects invalid winning-slip player identity without mutating settlement state", () => {
    const engine = createMeetingEngine({
      random: createSequenceRandom(0.5, 0.5, 0.5, 0.5, 0.5, 0.5),
    });
    engine.createMeeting({ preset: "Short" });
    engine.advancePhase();
    engine.advancePhase();
    engine.advancePhase();

    const winner = engine.getSnapshot().winningSnailName;
    expect(winner).not.toBeNull();
    const beforeInvalidSettlement = engine.getSnapshot();

    const emptyNameRecorded = engine.recordWinningSlip({
      playerName: "",
      snailName: winner ?? "",
      stakeGBP: 5,
    });
    const leadingSpaceRecorded = engine.recordWinningSlip({
      playerName: " Alex",
      snailName: winner ?? "",
      stakeGBP: 5,
    });
    const trailingSpaceRecorded = engine.recordWinningSlip({
      playerName: "Alex ",
      snailName: winner ?? "",
      stakeGBP: 5,
    });
    const tooLongNameRecorded = engine.recordWinningSlip({
      playerName: "A".repeat(41),
      snailName: winner ?? "",
      stakeGBP: 5,
    });

    expect(emptyNameRecorded).toBe(false);
    expect(leadingSpaceRecorded).toBe(false);
    expect(trailingSpaceRecorded).toBe(false);
    expect(tooLongNameRecorded).toBe(false);
    expect(engine.getSnapshot()).toEqual(beforeInvalidSettlement);
  });

  it("accepts winning-slip player identity at the 40-character v1 limit", () => {
    const engine = createMeetingEngine({
      random: createSequenceRandom(0.5, 0.5, 0.5, 0.5, 0.5, 0.5),
    });
    engine.createMeeting({ preset: "Short" });
    engine.advancePhase();
    engine.advancePhase();
    engine.advancePhase();

    const winner = engine.getSnapshot().winningSnailName;
    expect(winner).not.toBeNull();
    const maxLengthName = "A".repeat(40);

    const wasRecorded = engine.recordWinningSlip({
      playerName: maxLengthName,
      snailName: winner ?? "",
      stakeGBP: 5,
    });

    expect(wasRecorded).toBe(true);
    expect(engine.getSnapshot().winningSlips[0]?.playerName).toBe(
      maxLengthName,
    );
  });

  it("returns snapshots that cannot mutate engine state by reference", () => {
    const engine = createMeetingEngine({
      random: createSequenceRandom(0.5, 0.5, 0.5, 0.5, 0.5, 0.5),
    });
    engine.createMeeting({ preset: "Short" });

    const snapshotBefore = engine.getSnapshot();
    const speedBefore = snapshotBefore.snails[0]?.attributes.speed;
    const oddsBefore = snapshotBefore.decimalOddsBySnail["Steady Shell"];
    const snailToMutate = (
      snapshotBefore.snails as unknown as Array<{
        attributes: { speed: number };
      }>
    )[0];
    expect(snailToMutate).toBeDefined();
    snailToMutate!.attributes.speed = 1;
    (snapshotBefore.decimalOddsBySnail as unknown as Record<string, number>)[
      "Steady Shell"
    ] = 999;
    (
      snapshotBefore.simulationModifierBySnail as unknown as Record<
        string,
        number
      >
    )["Steady Shell"] = 99;

    const snapshotAfterExternalMutation = engine.getSnapshot();
    expect(snapshotAfterExternalMutation.snails[0]?.attributes.speed).toBe(
      speedBefore,
    );
    expect(
      snapshotAfterExternalMutation.decimalOddsBySnail["Steady Shell"],
    ).toBe(oddsBefore);
    expect(
      snapshotAfterExternalMutation.simulationModifierBySnail["Steady Shell"],
    ).toBe(0);

    engine.advancePhase();
    engine.advancePhase();
    engine.advancePhase();
    const winner = engine.getSnapshot().winningSnailName;
    expect(winner).not.toBeNull();
    engine.recordWinningSlip({
      playerName: "Alex",
      snailName: winner ?? "",
      stakeGBP: 10,
    });

    const snapshotWithSlip = engine.getSnapshot();
    const winningSlipToMutate = (
      snapshotWithSlip.winningSlips as unknown as Array<{ playerName: string }>
    )[0];
    expect(winningSlipToMutate).toBeDefined();
    winningSlipToMutate!.playerName = "Tampered";
    (
      snapshotWithSlip.totalPaidOutByPlayer as unknown as Record<string, number>
    ).Alex = -1;

    const snapshotAfterSlipMutation = engine.getSnapshot();
    expect(snapshotAfterSlipMutation.winningSlips[0]?.playerName).toBe("Alex");
    expect(
      snapshotAfterSlipMutation.totalPaidOutByPlayer["Alex"],
    ).toBeGreaterThan(0);
  });

  it("runs Stable Auction only on scheduled races for the selected Meeting length", () => {
    const engine = createMeetingEngine();
    engine.createMeeting({ preset: "Short" });

    expect(engine.getSnapshot().raceNumber).toBe(1);
    engine.advancePhase();
    engine.advancePhase();
    expect(engine.getSnapshot().racePhase).toBe("Running");

    engine.advancePhase();
    engine.advancePhase();
    expect(engine.getSnapshot().raceNumber).toBe(2);

    engine.advancePhase();
    engine.advancePhase();
    expect(engine.getSnapshot().racePhase).toBe("Auction");
    expect(engine.getSnapshot().lockedDecimalOddsBySnail).not.toBeNull();
  });

  it("uses the expected Stable Auction race schedule and order for every Meeting preset", () => {
    const expectedAuctionRacesByPreset = {
      Short: [2, 4],
      Standard: [3, 6, 9],
      Long: [2, 5, 7, 10, 13],
    } as const;

    for (const [preset, expectedRaceNumbers] of Object.entries(
      expectedAuctionRacesByPreset,
    ) as Array<
      [keyof typeof expectedAuctionRacesByPreset, ReadonlyArray<number>]
    >) {
      const engine = createMeetingEngine();
      engine.createMeeting({ preset });

      expect(engine.getSnapshot().stableAuctionRaceNumbers).toEqual(
        expectedRaceNumbers,
      );

      const encounteredAuctionRaces: number[] = [];

      while (engine.getSnapshot().lifecycle !== "Complete") {
        const snapshot = engine.getSnapshot();

        if (snapshot.racePhase === "Auction") {
          encounteredAuctionRaces.push(snapshot.raceNumber);
          engine.recordStableAuctionOutcome({
            winnerPlayerName: null,
            winningBidGBP: null,
            selectedSnailName: null,
          });
        }

        engine.advancePhase();
      }

      expect(encounteredAuctionRaces).toEqual(expectedRaceNumbers);
    }
  });

  it("requires host-recorded Stable Auction outcome before progressing to running on auction races", () => {
    const engine = createMeetingEngine();
    engine.createMeeting({ preset: "Short" });

    for (let i = 0; i < 6; i += 1) {
      engine.advancePhase();
    }
    expect(engine.getSnapshot().racePhase).toBe("Auction");

    engine.advancePhase();
    expect(engine.getSnapshot().racePhase).toBe("Auction");

    const wasRecorded = engine.recordStableAuctionOutcome({
      winnerPlayerName: null,
      winningBidGBP: null,
      selectedSnailName: null,
    });
    expect(wasRecorded).toBe(true);

    engine.advancePhase();
    expect(engine.getSnapshot().racePhase).toBe("Running");
    expect(engine.getSnapshot().stableAuctionOutcomes).toMatchObject([
      {
        raceNumber: 2,
        winnerPlayerName: null,
        winningBidGBP: null,
        selectedSnailName: null,
        enhancedAttribute: null,
        enhancementAmount: 0,
      },
    ]);
  });

  it("applies exactly one random +2 enhancement when there is a Stable Auction winner", () => {
    const engine = createMeetingEngine({
      random: createSequenceRandom(0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.2),
    });
    engine.createMeeting({ preset: "Short" });

    for (let i = 0; i < 6; i += 1) {
      engine.advancePhase();
    }
    expect(engine.getSnapshot().racePhase).toBe("Auction");

    const before = engine.getSnapshot();
    const selectedSnailName = before.snails[0]?.name ?? "";
    const selectedSnailBefore = before.snails.find(
      (snail) => snail.name === selectedSnailName,
    );
    expect(selectedSnailBefore).toBeDefined();

    const firstRecord = engine.recordStableAuctionOutcome({
      winnerPlayerName: "Alex",
      winningBidGBP: 12,
      selectedSnailName,
    });
    const secondRecord = engine.recordStableAuctionOutcome({
      winnerPlayerName: "Sam",
      winningBidGBP: 15,
      selectedSnailName: "Rapid Trail",
    });

    const after = engine.getSnapshot();
    const outcome = after.stableAuctionOutcomes[0];
    const selectedSnailAfter = after.snails.find(
      (snail) => snail.name === selectedSnailName,
    );

    expect(firstRecord).toBe(true);
    expect(secondRecord).toBe(false);
    expect(outcome?.enhancedAttribute).toBeDefined();
    const enhancedAttribute = outcome?.enhancedAttribute;
    if (enhancedAttribute) {
      expect(selectedSnailAfter?.attributes[enhancedAttribute]).toBe(
        Math.min(
          10,
          Math.max(
            1,
            (selectedSnailBefore?.attributes[enhancedAttribute] ?? 0) + 2,
          ),
        ),
      );
    }
    expect(after.stableAuctionOutcomes).toMatchObject([
      {
        raceNumber: 2,
        winnerPlayerName: "Alex",
        winningBidGBP: 12,
        selectedSnailName,
        enhancementAmount: 2,
      },
    ]);
  });

  it("does not mutate locked settlement odds after post-betting Stable Auction effects", () => {
    const engine = createMeetingEngine({
      random: createSequenceRandom(0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0),
    });
    engine.createMeeting({ preset: "Short" });

    for (let i = 0; i < 6; i += 1) {
      engine.advancePhase();
    }
    const lockedAtBettingClose = engine.getSnapshot().lockedDecimalOddsBySnail;
    expect(lockedAtBettingClose).not.toBeNull();

    const auctionSnapshot = engine.getSnapshot();
    const selectedSnailName = auctionSnapshot.snails[0]?.name ?? "";
    const wasRecorded = engine.recordStableAuctionOutcome({
      winnerPlayerName: "Alex",
      winningBidGBP: 10,
      selectedSnailName,
    });
    expect(wasRecorded).toBe(true);

    expect(engine.getSnapshot().lockedDecimalOddsBySnail).toEqual(
      lockedAtBettingClose,
    );
  });

  it("records no more than one random race event per race", () => {
    const engine = createMeetingEngine();
    engine.createMeeting({ preset: "Short" });

    advanceMeetingToComplete(engine);

    const snapshot = engine.getSnapshot();
    const eventRaceNumbers = snapshot.randomRaceEvents.map(
      (event) => event.raceNumber,
    );
    const uniqueRaceNumbers = new Set(eventRaceNumbers);

    expect(uniqueRaceNumbers.size).toBe(eventRaceNumbers.length);
    expect(eventRaceNumbers.length).toBeLessThanOrEqual(snapshot.totalRaces);
  });

  it("keeps random race events occasional and non-dominant across multiple seeded simulations", () => {
    const seeds = [7, 42, 123, 2026, 9001];
    const dominantAttributes = {
      speed: 10,
      stamina: 10,
      acceleration: 10,
      agility: 10,
      temperament: 10,
      mudTolerance: 10,
      finishingAbility: 10,
    };

    const weakAttributes = {
      speed: 1,
      stamina: 1,
      acceleration: 1,
      agility: 1,
      temperament: 1,
      mudTolerance: 1,
      finishingAbility: 1,
    };

    let totalRaces = 0;
    let totalEvents = 0;
    let totalDominantWins = 0;

    for (const seed of seeds) {
      const engine = createMeetingEngine({ random: createSeededRandom(seed) });
      let seedRaces = 0;
      let seedEvents = 0;
      let seedDominantWins = 0;

      for (let meeting = 0; meeting < 20; meeting += 1) {
        engine.createMeeting({ preset: "Standard" });
        let previousEventCount = 0;

        while (engine.getSnapshot().lifecycle !== "Complete") {
          const snapshot = engine.getSnapshot();

          if (snapshot.racePhase === "Pre-race") {
            const dominantSnailName = snapshot.snails[0]?.name ?? "";
            const weakSnailNames = snapshot.snails
              .slice(1)
              .map((snail) => snail.name);
            engine.setSnailAttributes({
              snailName: dominantSnailName,
              attributes: dominantAttributes,
            });
            weakSnailNames.forEach((snailName) => {
              engine.setSnailAttributes({
                snailName,
                attributes: weakAttributes,
              });
            });
            engine.advancePhase();
            continue;
          }

          if (snapshot.racePhase === "Auction") {
            engine.recordStableAuctionOutcome({
              winnerPlayerName: null,
              winningBidGBP: null,
              selectedSnailName: null,
            });
            engine.advancePhase();
            continue;
          }

            if (snapshot.racePhase === "Result") {
              seedRaces += 1;
            const dominantSnailName = snapshot.snails[0]?.name ?? "";
            if (snapshot.winningSnailName === dominantSnailName) {
              seedDominantWins += 1;
            }

            const eventCount = snapshot.randomRaceEvents.length;
            seedEvents += eventCount - previousEventCount;
            previousEventCount = eventCount;

            engine.advancePhase();
            continue;
          }

          engine.advancePhase();
        }
      }

      const seedEventRate = seedEvents / seedRaces;
      const seedDominantWinRate = seedDominantWins / seedRaces;

      expect(seedEventRate).toBeGreaterThanOrEqual(0.24);
      expect(seedEventRate).toBeLessThanOrEqual(0.46);
      expect(seedDominantWinRate).toBeGreaterThan(0.9);

      totalRaces += seedRaces;
      totalEvents += seedEvents;
      totalDominantWins += seedDominantWins;
    }

    const eventRate = totalEvents / totalRaces;
    const dominantWinRate = totalDominantWins / totalRaces;

    expect(eventRate).toBeGreaterThanOrEqual(0.3);
    expect(eventRate).toBeLessThanOrEqual(0.4);
    expect(dominantWinRate).toBeGreaterThan(0.9);
  });

  it("uses independent rolls for event occurrence and snail performance variation", () => {
    const engine = createMeetingEngine({
      random: createSequenceRandom(0.1, 0.5, 0.9, 0.95, 0.5, 0.5),
    });
    engine.createMeeting({ preset: "Short" });

    const equalAttributes = {
      speed: 6,
      stamina: 6,
      acceleration: 6,
      agility: 6,
      temperament: 6,
      mudTolerance: 6,
      finishingAbility: 6,
    };

    engine.setSnailAttributes({
      snailName: "Steady Shell",
      attributes: equalAttributes,
    });
    engine.setSnailAttributes({
      snailName: "Rapid Trail",
      attributes: equalAttributes,
    });
    engine.setSnailAttributes({
      snailName: "Moon Glide",
      attributes: equalAttributes,
    });

    engine.advancePhase();
    engine.advancePhase();
    engine.advancePhase();

    const snapshot = engine.getSnapshot();
    expect(snapshot.currentRandomRaceEvent).toEqual({
      raceNumber: 1,
      snailName: "Rapid Trail",
      effect: "setback",
      modifier: -0.18,
    });
    expect(snapshot.winningSnailName).toBe("Steady Shell");
  });

  it("sets and clears current random race event while preserving event history between races", () => {
    const engine = createMeetingEngine({
      random: createSequenceRandom(
        0.1,
        0.1,
        0.1,
        0.9,
        0.2,
        0.8,
        0.9,
        0.2,
        0.8,
        0.4,
        0.4,
        0.4,
        0.4,
        0.4,
        0.4,
      ),
    });
    engine.createMeeting({ preset: "Short" });

    expect(engine.getSnapshot().currentRandomRaceEvent).toBeNull();
    expect(engine.getSnapshot().randomRaceEvents).toHaveLength(0);

    engine.advancePhase();
    engine.advancePhase();
    expect(engine.getSnapshot().racePhase).toBe("Running");
    expect(engine.getSnapshot().currentRandomRaceEvent).toBeNull();

    engine.advancePhase();
    const raceOneResult = engine.getSnapshot();
    expect(raceOneResult.racePhase).toBe("Result");
    expect(raceOneResult.raceNumber).toBe(1);
    expect(raceOneResult.currentRandomRaceEvent).toEqual({
      raceNumber: 1,
      snailName: "Steady Shell",
      effect: "surge",
      modifier: 0.18,
    });
    expect(raceOneResult.randomRaceEvents).toEqual([
      raceOneResult.currentRandomRaceEvent,
    ]);

    const firstRaceEvent = raceOneResult.randomRaceEvents[0];
    expect(firstRaceEvent).toBeDefined();

    engine.advancePhase();
    const raceTwoPreRace = engine.getSnapshot();
    expect(raceTwoPreRace.racePhase).toBe("Pre-race");
    expect(raceTwoPreRace.raceNumber).toBe(2);
    expect(raceTwoPreRace.currentRandomRaceEvent).toBeNull();
    expect(raceTwoPreRace.randomRaceEvents).toEqual([firstRaceEvent]);

    engine.advancePhase();
    engine.advancePhase();
    expect(engine.getSnapshot().racePhase).toBe("Auction");
    expect(
      engine.recordStableAuctionOutcome({
        winnerPlayerName: null,
        winningBidGBP: null,
        selectedSnailName: null,
      }),
    ).toBe(true);

    engine.advancePhase();
    expect(engine.getSnapshot().racePhase).toBe("Running");
    expect(engine.getSnapshot().currentRandomRaceEvent).toBeNull();

    engine.advancePhase();
    const raceTwoResult = engine.getSnapshot();
    expect(raceTwoResult.racePhase).toBe("Result");
    expect(raceTwoResult.raceNumber).toBe(2);
    expect(raceTwoResult.currentRandomRaceEvent).toBeNull();
    expect(raceTwoResult.randomRaceEvents).toEqual([firstRaceEvent]);
  });
});
