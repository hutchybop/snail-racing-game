import { describe, expect, it } from "vitest";
import { createMeetingCompletionSummary } from "../../src/app/meetingCompletionSummary";

describe("Meeting completion summary", () => {
  it("uses informational recap copy without declaring an official meeting winner", () => {
    const summary = createMeetingCompletionSummary([
      {
        playerName: "Alex",
        totalPaidOutGBP: 42,
        winningSlipCount: 3,
      },
    ]);

    expect(summary.heading).toBe("Stats summary");
    expect(summary.subheading).toBe(
      "Informational recap only — this is not the official Meeting winner.",
    );
    expect(summary.officialWinnerNote).toBe(
      "Official Meeting winner is decided at the table by private bankroll outcome.",
    );
  });
});
