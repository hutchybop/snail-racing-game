import type {
  MeetingEngine,
  MeetingSnapshot,
} from "../../domain/meeting-engine/meetingEngine";

const initialSnapshot: MeetingSnapshot = {
  meetingName: "snail Race: Race Night",
  raceNumber: 1,
};

export const createUiMeetingEngineAdapter = (): MeetingEngine => ({
  getSnapshot: () => initialSnapshot,
});
