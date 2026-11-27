import {
  createMeetingEngine,
  type MeetingEngine,
} from "../../domain/meeting-engine/meetingEngine";

export const createUiMeetingEngineAdapter = (): MeetingEngine =>
  createMeetingEngine();
