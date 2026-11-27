import { createPhaserRacePresenter } from "../adapters/phaser/createPhaserRacePresenter";
import { createUiMeetingEngineAdapter } from "../adapters/ui/createUiMeetingEngineAdapter";
import type { MeetingLengthPreset } from "../domain/meeting-engine/meetingEngine";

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
  const render = (): void => {
    const snapshot = engine.getSnapshot();
    const canAdvance = snapshot.lifecycle === "In progress";

    root.innerHTML = `
      <div class="container py-5">
        <h1 class="display-5 mb-3">${snapshot.meetingName}</h1>
        <div class="row g-3 align-items-end mb-4">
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
            <button class="btn btn-outline-primary" id="advance-phase" type="button" ${canAdvance ? "" : "disabled"}>
              Advance phase
            </button>
          </div>
        </div>
        <p class="mb-1"><strong>Lifecycle:</strong> ${snapshot.lifecycle}</p>
        <p class="mb-1"><strong>Preset:</strong> ${snapshot.meetingLengthPreset} (${snapshot.totalRaces} races)</p>
        <p class="mb-1"><strong>Race:</strong> ${snapshot.raceNumber > 0 ? `${snapshot.raceNumber}/${snapshot.totalRaces}` : "-"}</p>
        <p class="mb-0"><strong>Phase:</strong> ${snapshot.racePhase}</p>
      </div>
    `;

    const presetSelect = root.querySelector<HTMLSelectElement>("#meeting-preset");
    const createMeetingButton = root.querySelector<HTMLButtonElement>(
      "#create-meeting",
    );
    const advancePhaseButton = root.querySelector<HTMLButtonElement>(
      "#advance-phase",
    );

    createMeetingButton?.addEventListener("click", () => {
      const preset = (presetSelect?.value ?? "Standard") as MeetingLengthPreset;
      engine.createMeeting({ preset });
      render();
    });

    advancePhaseButton?.addEventListener("click", () => {
      engine.advancePhase();
      render();
    });

    presenter.attach(root, snapshot);
  };

  render();
};
