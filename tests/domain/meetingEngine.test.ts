import { describe, expect, it } from "vitest";
import { createMeetingEngine } from "../../src/domain/meeting-engine/meetingEngine";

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

    for (let i = 0; i < (6 - 1) * 4; i += 1) {
      engine.advancePhase();
    }

    expect(engine.getSnapshot()).toMatchObject({
      raceNumber: 6,
      racePhase: "Complete",
      lifecycle: "Complete",
    });
  });

  it("locks odds at betting close and uses locked odds for rounded GBP payout", () => {
    const engine = createMeetingEngine();
    engine.createMeeting({ preset: "Short" });

    engine.setHorseOdds({ horseName: "Steady Shell", decimalOdds: 2.49 });
    engine.advancePhase();
    engine.setHorseOdds({ horseName: "Steady Shell", decimalOdds: 2.4 });

    engine.advancePhase();
    engine.setHorseOdds({ horseName: "Steady Shell", decimalOdds: 9.9 });
    engine.advancePhase();

    const wasRecorded = engine.recordWinningSlip({
      playerName: "Alex",
      horseName: "Steady Shell",
      stakeGBP: 5,
    });

    expect(wasRecorded).toBe(true);
    expect(engine.getSnapshot().winningSlips).toMatchObject([
      {
        playerName: "Alex",
        horseName: "Steady Shell",
        decimalOdds: 2.4,
        payoutGBP: 12,
      },
    ]);
    expect(engine.getSnapshot().totalPaidOutByPlayer).toMatchObject({
      Alex: 12,
    });
  });

  it("does not record losing bets; only winning slips are captured", () => {
    const engine = createMeetingEngine();
    engine.createMeeting({ preset: "Short" });
    engine.setHorseOdds({ horseName: "Steady Shell", decimalOdds: 2.2 });
    engine.setHorseOdds({ horseName: "Rapid Trail", decimalOdds: 3.2 });

    engine.advancePhase();
    engine.advancePhase();
    engine.advancePhase();

    const losingRecorded = engine.recordWinningSlip({
      playerName: "Sam",
      horseName: "Rapid Trail",
      stakeGBP: 10,
    });
    const winningRecorded = engine.recordWinningSlip({
      playerName: "Sam",
      horseName: "Steady Shell",
      stakeGBP: 10,
    });

    expect(losingRecorded).toBe(false);
    expect(winningRecorded).toBe(true);
    expect(engine.getSnapshot().winningSlips).toHaveLength(1);
    expect(engine.getSnapshot().winningSlips[0]).toMatchObject({
      playerName: "Sam",
      horseName: "Steady Shell",
      payoutGBP: 22,
    });
  });
});
