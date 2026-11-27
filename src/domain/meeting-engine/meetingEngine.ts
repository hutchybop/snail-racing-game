export interface MeetingEngine {
  getSnapshot(): MeetingSnapshot;
}

export interface MeetingSnapshot {
  meetingName: string;
  raceNumber: number;
}
