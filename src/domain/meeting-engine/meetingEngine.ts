export interface MeetingEngine {
  createMeeting(input: CreateMeetingInput): void;
  advancePhase(): void;
  setHorseOdds(input: SetHorseOddsInput): void;
  recordWinningSlip(input: RecordWinningSlipInput): boolean;
  getSnapshot(): MeetingSnapshot;
}

export interface CreateMeetingInput {
  preset: MeetingLengthPreset;
}

export type MeetingLengthPreset = "Short" | "Standard" | "Long";
export type RacePhase = "Pre-race" | "Betting" | "Running" | "Result" | "Complete";
export type MeetingLifecycle = "Not started" | "In progress" | "Complete";

export interface SetHorseOddsInput {
  horseName: string;
  decimalOdds: number;
}

export interface RecordWinningSlipInput {
  playerName: string;
  horseName: string;
  stakeGBP: number;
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
  decimalOddsByHorse: Readonly<Record<string, number>>;
  lockedDecimalOddsByHorse: Readonly<Record<string, number>> | null;
  winningHorseName: string | null;
  winningSlips: ReadonlyArray<WinningSlip>;
  totalPaidOutByPlayer: Readonly<Record<string, number>>;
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
const defaultDecimalOddsByHorse: Record<string, number> = {
  "Steady Shell": 2.8,
  "Rapid Trail": 3.6,
  "Moon Glide": 4.4,
};

const cloneDefaultOdds = (): Record<string, number> => ({
  ...defaultDecimalOddsByHorse,
});

const toLockedOdds = (
  decimalOddsByHorse: Readonly<Record<string, number>>,
): Record<string, number> => ({ ...decimalOddsByHorse });

const findWinningHorse = (lockedDecimalOddsByHorse: Readonly<Record<string, number>>): string | null => {
  let winner: string | null = null;
  let winnerOdds = Number.POSITIVE_INFINITY;

  for (const horseName of Object.keys(lockedDecimalOddsByHorse)) {
    const odds = lockedDecimalOddsByHorse[horseName];
    if (odds === undefined) {
      continue;
    }

    const hasBetterOdds = odds < winnerOdds;
    const hasTieBreakWin = odds === winnerOdds && winner !== null && horseName < winner;

    if (hasBetterOdds || winner === null || hasTieBreakWin) {
      winner = horseName;
      winnerOdds = odds;
    }
  }

  return winner;
};

export const createMeetingEngine = (): MeetingEngine => {
  let snapshot: MeetingSnapshot = {
    meetingName,
    meetingLengthPreset: "Standard",
    totalRaces: racesByPreset.Standard,
    raceNumber: 0,
    racePhase: "Pre-race",
    lifecycle: "Not started",
    decimalOddsByHorse: cloneDefaultOdds(),
    lockedDecimalOddsByHorse: null,
    winningHorseName: null,
    winningSlips: [],
    totalPaidOutByPlayer: {},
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
        decimalOddsByHorse: cloneDefaultOdds(),
        lockedDecimalOddsByHorse: null,
        winningHorseName: null,
        winningSlips: [],
        totalPaidOutByPlayer: {},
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
        snapshot = {
          ...snapshot,
          racePhase: "Running",
          lockedDecimalOddsByHorse: toLockedOdds(snapshot.decimalOddsByHorse),
        };
        return;
      }

      if (snapshot.racePhase === "Running") {
        const lockedOdds = snapshot.lockedDecimalOddsByHorse;
        const winningHorseName =
          lockedOdds === null ? null : findWinningHorse(lockedOdds);
        snapshot = {
          ...snapshot,
          racePhase: "Result",
          winningHorseName,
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
        snapshot = {
          ...snapshot,
          raceNumber: snapshot.raceNumber + 1,
          racePhase: "Pre-race",
          decimalOddsByHorse: cloneDefaultOdds(),
          lockedDecimalOddsByHorse: null,
          winningHorseName: null,
        };
        return;
      }

      snapshot = {
        ...snapshot,
        racePhase: raceFlow[currentIndex + 1] ?? snapshot.racePhase,
      };
    },
    setHorseOdds: ({ horseName, decimalOdds }) => {
      const canSetOdds =
        snapshot.lifecycle === "In progress" &&
        (snapshot.racePhase === "Pre-race" || snapshot.racePhase === "Betting") &&
        decimalOdds >= 1;

      if (!canSetOdds) {
        return;
      }

      if (snapshot.decimalOddsByHorse[horseName] === undefined) {
        return;
      }

      snapshot = {
        ...snapshot,
        decimalOddsByHorse: {
          ...snapshot.decimalOddsByHorse,
          [horseName]: decimalOdds,
        },
      };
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
        stakeGBP >= 1;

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
    getSnapshot: () => snapshot,
  };
};
