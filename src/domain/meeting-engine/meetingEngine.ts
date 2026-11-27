export interface MeetingEngine {
  createMeeting(input: CreateMeetingInput): void;
  advancePhase(): void;
  getSnapshot(): MeetingSnapshot;
}

export interface CreateMeetingInput {
  preset: MeetingLengthPreset;
}

export type MeetingLengthPreset = "Short" | "Standard" | "Long";
export type RacePhase = "Pre-race" | "Betting" | "Running" | "Result" | "Complete";
export type MeetingLifecycle = "Not started" | "In progress" | "Complete";

export interface MeetingSnapshot {
  meetingName: string;
  meetingLengthPreset: MeetingLengthPreset;
  totalRaces: number;
  raceNumber: number;
  racePhase: RacePhase;
  lifecycle: MeetingLifecycle;
}

const racesByPreset: Record<MeetingLengthPreset, number> = {
  Short: 6,
  Standard: 10,
  Long: 14,
};

const raceFlow: ReadonlyArray<Exclude<RacePhase, "Complete">> = [
  "Pre-race",
  "Betting",
  "Running",
  "Result",
];

const meetingName = "snail Race: Race Night";

export const createMeetingEngine = (): MeetingEngine => {
  let snapshot: MeetingSnapshot = {
    meetingName,
    meetingLengthPreset: "Standard",
    totalRaces: racesByPreset.Standard,
    raceNumber: 0,
    racePhase: "Pre-race",
    lifecycle: "Not started",
  };

  return {
    createMeeting: ({ preset }) => {
      snapshot = {
        meetingName,
        meetingLengthPreset: preset,
        totalRaces: racesByPreset[preset],
        raceNumber: 1,
        racePhase: "Pre-race",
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
        snapshot = {
          ...snapshot,
          raceNumber: snapshot.raceNumber + 1,
          racePhase: "Pre-race",
        };
        return;
      }

      snapshot = {
        ...snapshot,
        racePhase: raceFlow[currentIndex + 1] ?? snapshot.racePhase,
      };
    },
    getSnapshot: () => snapshot,
  };
};
