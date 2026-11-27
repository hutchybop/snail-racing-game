import "phaser";
import type { MeetingSnapshot } from "../../domain/meeting-engine/meetingEngine";

export interface PhaserRacePresenter {
  attach(container: Element, snapshot: MeetingSnapshot): void;
}

export const createPhaserRacePresenter = (): PhaserRacePresenter => ({
  attach: (_container, _snapshot) => {
    // Phaser integration lands in a follow-up slice.
  },
});
