/**
 * States that a contact can be in.
 */
export enum ContactStateType {
  Incoming = "incoming",
  Pending = "pending",
  Connecting = "connecting",
  Connected = "connected",
  Missed = "missed",
  Rejected = "rejected",
  Error = "error",
  Ended = "ended",
  Paused = "paused",
}

/**
 * Contact state information.
 */
export type ContactState =
  | { value: ContactStateType }
  | { value: "other"; actual: string };

/**
 * States that a participant can be in.
 */
export enum ParticipantStateType {
  Connecting = "connecting",
  Connected = "connected",
  Hold = "hold",
  Disconnected = "disconnected",
  Rejected = "rejected",
  SilentMonitor = "silent_monitor",
  Barge = "barge",
}

/**
 * Participant state information.
 */
export type ParticipantState =
  | { value: ParticipantStateType }
  | { value: "other"; actual: string };
