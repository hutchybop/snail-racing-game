export interface MeetingCompletionSummaryRow {
  playerName: string;
  totalPaidOutGBP: number;
  winningSlipCount: number;
}

export interface MeetingCompletionSummary {
  heading: string;
  subheading: string;
  officialWinnerNote: string;
  rows: ReadonlyArray<MeetingCompletionSummaryRow>;
}

export const createMeetingCompletionSummary = (
  rows: ReadonlyArray<MeetingCompletionSummaryRow>,
): MeetingCompletionSummary => ({
  heading: "Stats summary",
  subheading:
    "Informational recap only — this is not the official Meeting winner.",
  officialWinnerNote:
    "Official Meeting winner is decided at the table by private bankroll outcome.",
  rows,
});
