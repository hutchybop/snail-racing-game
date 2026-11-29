import { createPhaserRacePresenter } from "../adapters/phaser/createPhaserRacePresenter";
import { createUiMeetingEngineAdapter } from "../adapters/ui/createUiMeetingEngineAdapter";
import { createMeetingCompletionSummary } from "./meetingCompletionSummary";
import type {
  MeetingLengthPreset,
  MeetingSnapshot,
} from "../domain/meeting-engine/meetingEngine";

const presetOptions: ReadonlyArray<MeetingLengthPreset> = [
  "Short",
  "Standard",
  "Long",
];
const raceAnimationDurationMs = 25000;
const snailAttributeColumns = [
  ["speed", "Speed"],
  ["stamina", "Stamina"],
  ["acceleration", "Acceleration"],
  ["agility", "Agility"],
  ["temperament", "Temperament"],
  ["mudTolerance", "Mud tolerance"],
  ["finishingAbility", "Finishing ability"],
] as const;

export const mountApp = (root: Element | null): void => {
  if (!root) {
    throw new Error("App root '#app' was not found.");
  }

  const engine = createUiMeetingEngineAdapter();
  const presenter = createPhaserRacePresenter();
  let playbackMode: "idle" | "play" | "skip" = "idle";
  let revealTimer: ReturnType<typeof setTimeout> | null = null;
  const revealedResultRaceNumbers = new Set<number>();
  const settledResultRaceNumbers = new Set<number>();

  const toLabel = (value: string): string =>
    value
      .replace(/([A-Z])/g, " $1")
      .replace(/^./, (char) => char.toUpperCase());

  const createEventCue = (
    snapshot: MeetingSnapshot,
  ): { target: string; effect: string } | null => {
    const event = snapshot.currentRandomRaceEvent;
    if (!event) {
      return null;
    }

    const effectText =
      event.effect === "surge" ? "gains burst" : "hits setback";
    return { target: event.snailName, effect: effectText };
  };

  const createEnhancementCue = (
    snapshot: MeetingSnapshot,
  ): { target: string; effect: string } | null => {
    const outcome = snapshot.stableAuctionOutcomes.find(
      (entry) => entry.raceNumber === snapshot.raceNumber,
    );
    if (!outcome?.selectedSnailName || !outcome.enhancedAttribute) {
      return null;
    }

    return {
      target: outcome.selectedSnailName,
      effect: `gains +${outcome.enhancementAmount} ${toLabel(outcome.enhancedAttribute)}`,
    };
  };

  const formatGBP = (amount: number): string => `£${amount.toLocaleString()}`;
  const formatDecimalOdds = (odds: number): string => odds.toFixed(2);

  const clearRevealTimer = (): void => {
    if (revealTimer !== null) {
      clearTimeout(revealTimer);
      revealTimer = null;
    }
  };

  const render = (): void => {
    const snapshot = engine.getSnapshot();
    const canAdvanceSetup =
      snapshot.lifecycle === "In progress" &&
      (snapshot.racePhase === "Pre-race" ||
        snapshot.racePhase === "Betting" ||
        snapshot.racePhase === "Auction");
    const canPlay = snapshot.racePhase === "Running";
    const canSkip =
      snapshot.racePhase === "Running" || snapshot.racePhase === "Result";
    const isResultRevealed =
      snapshot.racePhase === "Result" &&
      revealedResultRaceNumbers.has(snapshot.raceNumber);
    const canSettleRace = isResultRevealed && snapshot.winningSnailName !== null;
    const isRaceSettled = settledResultRaceNumbers.has(snapshot.raceNumber);
    const canNext = snapshot.racePhase === "Result" && isResultRevealed && isRaceSettled;
    const eventCue = createEventCue(snapshot);
    const enhancementCue = createEnhancementCue(snapshot);
    const raceAuctionOutcome = snapshot.stableAuctionOutcomes.find(
      (entry) => entry.raceNumber === snapshot.raceNumber,
    );
    const raceWinningSlips = snapshot.winningSlips.filter(
      (slip) => slip.raceNumber === snapshot.raceNumber,
    );
    const oddsRows = snapshot.snails
      .map((snail) => {
        const odds = snapshot.decimalOddsBySnail[snail.name] ?? 0;
        return `
          <tr>
            <th scope="row">${snail.name}</th>
            <td>${snail.attributes.speed}</td>
            <td>${snail.attributes.stamina}</td>
            <td>${snail.attributes.acceleration}</td>
            <td>${snail.attributes.agility}</td>
            <td>${snail.attributes.temperament}</td>
            <td>${snail.attributes.mudTolerance}</td>
            <td>${snail.attributes.finishingAbility}</td>
            <td><strong>${formatDecimalOdds(odds)}</strong></td>
          </tr>
        `;
      })
      .join("");
    const bettingPanelMarkup =
      snapshot.racePhase !== "Betting"
        ? ""
        : `
          <section class="card mt-3">
            <div class="card-body">
              <h2 class="h5 mb-2">Betting board</h2>
              <p class="mb-3">Snail attributes and decimal odds for this race.</p>
              <div class="table-responsive">
                <table class="table table-sm table-dark align-middle mb-0">
                  <thead>
                    <tr>
                      <th scope="col">Snail</th>
                      ${snailAttributeColumns
                        .map(([, label]) => `<th scope="col">${label}</th>`)
                        .join("")}
                      <th scope="col">Decimal odds</th>
                    </tr>
                  </thead>
                  <tbody>${oddsRows}</tbody>
                </table>
              </div>
            </div>
          </section>
        `;
    const auctionPanelMarkup =
      snapshot.racePhase !== "Auction"
        ? ""
        : `
          <section class="card mt-3">
            <div class="card-body">
              <h2 class="h5 mb-2">Stable Auction</h2>
              <p class="mb-3">Run bidding off-app, then record the auction outcome here.</p>
              ${
                raceAuctionOutcome
                  ? `<p class="mb-0"><strong>Auction recorded:</strong> ${
                      raceAuctionOutcome.winnerPlayerName === null
                        ? "No winner (no enhancement)"
                        : `${raceAuctionOutcome.winnerPlayerName} won with ${formatGBP(raceAuctionOutcome.winningBidGBP ?? 0)} and enhanced ${raceAuctionOutcome.selectedSnailName}`
                    }</p>`
                  : `<form id="auction-form" class="row g-2">
                      <div class="col-sm-4">
                        <label class="form-label" for="auction-player">Winning player</label>
                        <input class="form-control" id="auction-player" maxlength="40" />
                      </div>
                      <div class="col-sm-3">
                        <label class="form-label" for="auction-bid">Winning bid (£)</label>
                        <input class="form-control" id="auction-bid" min="1" step="1" type="number" />
                      </div>
                      <div class="col-sm-3">
                        <label class="form-label" for="auction-snail">Snail to enhance</label>
                        <select class="form-select" id="auction-snail">
                          ${snapshot.snails
                            .map(
                              (snail) =>
                                `<option value="${snail.name}">${snail.name}</option>`,
                            )
                            .join("")}
                        </select>
                      </div>
                      <div class="col-sm-12 d-flex gap-2 mt-3">
                        <button class="btn btn-primary" id="record-auction" type="submit">Record winner</button>
                        <button class="btn btn-outline-secondary" id="record-auction-none" type="button">No winner / skip</button>
                      </div>
                    </form>`
              }
            </div>
          </section>
        `;
    const settlementRows = raceWinningSlips
      .map(
        (slip) => `
          <tr>
            <td>${slip.playerName}</td>
            <td>${formatGBP(slip.stakeGBP)}</td>
            <td>${formatDecimalOdds(slip.decimalOdds)}</td>
            <td>${formatGBP(slip.payoutGBP)}</td>
          </tr>
        `,
      )
      .join("");
    const settlementPanelMarkup =
      snapshot.racePhase !== "Result"
        ? ""
        : `
          <section class="card mt-3">
            <div class="card-body">
              <h2 class="h5 mb-2">Race settlement</h2>
              ${
                !isResultRevealed
                  ? `<p class="mb-0">Winner is hidden until race reveal completes. Use <strong>Skip animation</strong> to reveal now.</p>`
                  : `<p class="mb-2"><strong>Winning snail:</strong> ${snapshot.winningSnailName ?? "—"}</p>
                     <p class="mb-3"><strong>Locked odds:</strong> ${
                       snapshot.winningSnailName
                         ? formatDecimalOdds(
                             snapshot.lockedDecimalOddsBySnail?.[
                               snapshot.winningSnailName
                             ] ?? 0,
                           )
                         : "—"
                     }</p>
                     ${
                       canSettleRace
                         ? `<form class="row g-2 mb-3" id="settlement-form">
                              <div class="col-sm-4">
                                <label class="form-label" for="settlement-player">Player</label>
                                <input class="form-control" id="settlement-player" maxlength="40" />
                              </div>
                              <div class="col-sm-3">
                                <label class="form-label" for="settlement-stake">Stake (£)</label>
                                <input class="form-control" id="settlement-stake" min="1" step="1" type="number" />
                              </div>
                              <div class="col-sm-12 d-flex gap-2 mt-3">
                                <button class="btn btn-primary" type="submit">Add winning slip</button>
                                <button class="btn btn-outline-success" id="settlement-done" type="button" ${
                                  isRaceSettled ? "disabled" : ""
                                }>
                                  ${isRaceSettled ? "Race settled" : "Done settling race"}
                                </button>
                              </div>
                            </form>`
                         : ""
                     }
                     ${
                       raceWinningSlips.length === 0
                         ? '<p class="mb-0">No winning slips recorded yet.</p>'
                         : `<div class="table-responsive">
                              <table class="table table-sm table-dark mb-0">
                                <thead>
                                  <tr>
                                    <th scope="col">Player</th>
                                    <th scope="col">Stake</th>
                                    <th scope="col">Odds</th>
                                    <th scope="col">Payout</th>
                                  </tr>
                                </thead>
                                <tbody>${settlementRows}</tbody>
                              </table>
                            </div>`
                     }`
              }
            </div>
          </section>
        `;
    const completionSummary = createMeetingCompletionSummary(
      snapshot.statsSummaryByPlayer,
    );
    const completionRows = completionSummary.rows
      .map(
        (row) => `
            <tr>
              <td>${row.playerName}</td>
              <td>${formatGBP(row.totalPaidOutGBP)}</td>
              <td>${row.winningSlipCount}</td>
            </tr>
          `,
      )
      .join("");
    const completionSummaryMarkup =
      snapshot.lifecycle !== "Complete"
        ? ""
        : `
          <section class="card mt-4">
            <div class="card-body">
              <h2 class="h4 mb-2">${completionSummary.heading}</h2>
              <p class="mb-2">${completionSummary.subheading}</p>
              <p class="mb-3"><em>${completionSummary.officialWinnerNote}</em></p>
              ${
                completionSummary.rows.length === 0
                  ? '<p class="mb-0">No winning slips were recorded for this Meeting.</p>'
                  : `<div class="table-responsive">
                      <table class="table table-sm mb-0">
                        <thead>
                          <tr>
                            <th scope="col">Player</th>
                            <th scope="col">Total paid out</th>
                            <th scope="col">Winning slips</th>
                          </tr>
                        </thead>
                        <tbody>${completionRows}</tbody>
                      </table>
                    </div>`
              }
            </div>
          </section>
        `;

    root.innerHTML = `
      <div class="container py-5">
        <h1 class="display-5 mb-3">${snapshot.meetingName}</h1>
        <div class="row g-3 align-items-end mb-4 race-hud">
          <div class="col-sm-4">
            <label class="form-label" for="meeting-preset">Meeting length</label>
            <select class="form-select" id="meeting-preset">
              ${presetOptions
                .map(
                  (preset) =>
                    `<option value="${preset}" ${snapshot.meetingLengthPreset === preset ? "selected" : ""}>${preset}</option>`,
                )
                .join("")}
            </select>
          </div>
          <div class="col-sm-auto">
            <button class="btn btn-primary" id="create-meeting" type="button">Create Meeting</button>
          </div>
          <div class="col-sm-auto">
            <button class="btn btn-outline-primary" id="advance-phase" type="button" ${canAdvanceSetup ? "" : "disabled"}>
              Advance setup
            </button>
          </div>
          <div class="col-sm-auto">
            <button class="btn btn-outline-success" id="play-race" type="button" ${canPlay ? "" : "disabled"}>
              Play
            </button>
          </div>
          <div class="col-sm-auto">
            <button class="btn btn-outline-warning" id="skip-race" type="button" ${canSkip ? "" : "disabled"}>
              Skip animation
            </button>
          </div>
          <div class="col-sm-auto">
            <button class="btn btn-outline-info" id="next-race" type="button" ${canNext ? "" : "disabled"}>
              Next race
            </button>
          </div>
        </div>
        <p class="mb-1"><strong>Lifecycle:</strong> ${snapshot.lifecycle}</p>
        <p class="mb-1"><strong>Preset:</strong> ${snapshot.meetingLengthPreset} (${snapshot.totalRaces} races)</p>
        <p class="mb-1"><strong>Race:</strong> ${snapshot.raceNumber > 0 ? `${snapshot.raceNumber}/${snapshot.totalRaces}` : "-"}</p>
        <p class="mb-3"><strong>Phase:</strong> ${snapshot.racePhase}</p>
        <section class="race-track-zone mb-3">
          <div id="race-track"></div>
        </section>
        <section class="race-ticker-zone p-3">
          <p class="mb-1"><strong>Latest event:</strong> ${
            eventCue
              ? `[⚡] [${eventCue.target}] [${eventCue.effect}]`
              : "[ℹ️] [All snails] [No active event]"
          }</p>
          <p class="mb-0"><strong>Enhancement:</strong> ${
            enhancementCue
              ? `[✨] [${enhancementCue.target}] [${enhancementCue.effect}]`
              : "[✨] [All snails] [No active enhancement]"
            }</p>
        </section>
        ${bettingPanelMarkup}
        ${auctionPanelMarkup}
        ${settlementPanelMarkup}
        ${completionSummaryMarkup}
      </div>
    `;

    const presetSelect =
      root.querySelector<HTMLSelectElement>("#meeting-preset");
    const createMeetingButton =
      root.querySelector<HTMLButtonElement>("#create-meeting");
    const advancePhaseButton =
      root.querySelector<HTMLButtonElement>("#advance-phase");
    const playRaceButton = root.querySelector<HTMLButtonElement>("#play-race");
    const skipRaceButton = root.querySelector<HTMLButtonElement>("#skip-race");
    const nextRaceButton = root.querySelector<HTMLButtonElement>("#next-race");
    const raceTrackContainer = root.querySelector<HTMLElement>("#race-track");
    const auctionForm = root.querySelector<HTMLFormElement>("#auction-form");
    const recordAuctionNoneButton =
      root.querySelector<HTMLButtonElement>("#record-auction-none");
    const settlementForm =
      root.querySelector<HTMLFormElement>("#settlement-form");
    const settlementDoneButton =
      root.querySelector<HTMLButtonElement>("#settlement-done");

    createMeetingButton?.addEventListener("click", () => {
      const preset = (presetSelect?.value ?? "Standard") as MeetingLengthPreset;
      clearRevealTimer();
      revealedResultRaceNumbers.clear();
      settledResultRaceNumbers.clear();
      engine.createMeeting({ preset });
      playbackMode = "idle";
      render();
    });

    advancePhaseButton?.addEventListener("click", () => {
      playbackMode = "idle";
      engine.advancePhase();
      render();
    });

    playRaceButton?.addEventListener("click", () => {
      if (snapshot.racePhase !== "Running") {
        return;
      }

      clearRevealTimer();
      playbackMode = "play";
      engine.advancePhase();
      const revealedRaceNumber = snapshot.raceNumber;
      revealTimer = setTimeout(() => {
        revealedResultRaceNumbers.add(revealedRaceNumber);
        playbackMode = "idle";
        render();
      }, raceAnimationDurationMs);
      render();
    });

    skipRaceButton?.addEventListener("click", () => {
      if (snapshot.racePhase === "Running") {
        clearRevealTimer();
        engine.advancePhase();
        revealedResultRaceNumbers.add(snapshot.raceNumber);
      } else if (snapshot.racePhase === "Result") {
        clearRevealTimer();
        revealedResultRaceNumbers.add(snapshot.raceNumber);
      }
      playbackMode = "skip";
      render();
    });

    nextRaceButton?.addEventListener("click", () => {
      if (snapshot.racePhase !== "Result") {
        return;
      }
      if (!revealedResultRaceNumbers.has(snapshot.raceNumber)) {
        return;
      }
      if (!settledResultRaceNumbers.has(snapshot.raceNumber)) {
        return;
      }

      playbackMode = "idle";
      engine.advancePhase();
      render();
    });

    auctionForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      const playerInput = root.querySelector<HTMLInputElement>("#auction-player");
      const bidInput = root.querySelector<HTMLInputElement>("#auction-bid");
      const snailSelect = root.querySelector<HTMLSelectElement>("#auction-snail");
      const winnerPlayerName = playerInput?.value ?? "";
      const winningBidGBP = Number(bidInput?.value ?? Number.NaN);
      const selectedSnailName = snailSelect?.value ?? "";
      engine.recordStableAuctionOutcome({
        winnerPlayerName,
        winningBidGBP,
        selectedSnailName,
      });
      render();
    });

    recordAuctionNoneButton?.addEventListener("click", () => {
      engine.recordStableAuctionOutcome({
        winnerPlayerName: null,
        winningBidGBP: null,
        selectedSnailName: null,
      });
      render();
    });

    settlementForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      if (snapshot.winningSnailName === null) {
        return;
      }
      const playerInput =
        root.querySelector<HTMLInputElement>("#settlement-player");
      const stakeInput = root.querySelector<HTMLInputElement>("#settlement-stake");
      const playerName = playerInput?.value ?? "";
      const stakeGBP = Number(stakeInput?.value ?? Number.NaN);
      engine.recordWinningSlip({
        playerName,
        snailName: snapshot.winningSnailName,
        stakeGBP,
      });
      render();
    });

    settlementDoneButton?.addEventListener("click", () => {
      settledResultRaceNumbers.add(snapshot.raceNumber);
      render();
    });

    if (raceTrackContainer) {
      presenter.attach(raceTrackContainer, {
        snapshot,
        playbackMode,
        showWinner: isResultRevealed,
      });
    }
  };

  render();
};
