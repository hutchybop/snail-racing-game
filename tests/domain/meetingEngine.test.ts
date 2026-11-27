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
});
