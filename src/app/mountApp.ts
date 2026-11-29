import { createPhaserRacePresenter } from "../adapters/phaser/createPhaserRacePresenter";
import { createUiMeetingEngineAdapter } from "../adapters/ui/createUiMeetingEngineAdapter";
import type {
  MeetingLengthPreset,
  MeetingSnapshot,
} from "../domain/meeting-engine/meetingEngine";

const presetOptions: ReadonlyArray<MeetingLengthPreset> = [
  "Short",
  "Standard",
  "Long",
];

export const mountApp = (root: Element | null): void => {
  if (!root) {
    throw new Error("App root '#app' was not found.");
  }

  const engine = createUiMeetingEngineAdapter();
  const presenter = createPhaserRacePresenter();
  let playbackMode: "idle" | "play" | "skip" = "idle";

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
    const canNext = snapshot.racePhase === "Result";
    const eventCue = createEventCue(snapshot);
    const enhancementCue = createEnhancementCue(snapshot);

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

    createMeetingButton?.addEventListener("click", () => {
      const preset = (presetSelect?.value ?? "Standard") as MeetingLengthPreset;
      engine.createMeeting({ preset });
      playbackMode = "idle";
      render();
    });

    advancePhaseButton?.addEventListener("click", () => {
      if (snapshot.racePhase === "Auction") {
        engine.recordStableAuctionOutcome({
          winnerPlayerName: null,
          winningBidGBP: null,
          selectedSnailName: null,
        });
      }
      playbackMode = "idle";
      engine.advancePhase();
      render();
    });

    playRaceButton?.addEventListener("click", () => {
      if (snapshot.racePhase !== "Running") {
        return;
      }

      playbackMode = "play";
      engine.advancePhase();
      render();
    });

    skipRaceButton?.addEventListener("click", () => {
      if (snapshot.racePhase === "Running") {
        engine.advancePhase();
      }
      playbackMode = "skip";
      render();
    });

    nextRaceButton?.addEventListener("click", () => {
      if (snapshot.racePhase !== "Result") {
        return;
      }

      playbackMode = "idle";
      engine.advancePhase();
      render();
    });

    if (raceTrackContainer) {
      presenter.attach(raceTrackContainer, { snapshot, playbackMode });
    }
  };

  render();
};
