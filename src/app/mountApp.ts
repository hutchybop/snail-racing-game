import { createPhaserRacePresenter } from "../adapters/phaser/createPhaserRacePresenter";
import { createUiMeetingEngineAdapter } from "../adapters/ui/createUiMeetingEngineAdapter";

export const mountApp = (root: Element | null): void => {
  if (!root) {
    throw new Error("App root '#app' was not found.");
  }

  const engine = createUiMeetingEngineAdapter();
  const presenter = createPhaserRacePresenter();
  const snapshot = engine.getSnapshot();

  root.innerHTML = `
    <div class="container py-5">
      <h1 class="display-5 mb-3">${snapshot.meetingName}</h1>
      <p class="lead mb-4">Race ${snapshot.raceNumber}</p>
      <p class="mb-0 text-secondary">Foundation scaffold loaded.</p>
    </div>
  `;

  presenter.attach(root, snapshot);
};
