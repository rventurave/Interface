export type TrackingStatus = 'idle' | 'starting' | 'calibrating' | 'recording' | 'paused' | 'finished';
export interface Rect { x: number; y: number; width: number; height: number }
export interface GazeSample {
  sessionId: string;
  timestamp: string;
  elapsedMs: number;
  x: number;
  y: number;
  dwellMs: number;
  viewport: { width: number; height: number; dpr: number };
  scroll: { x: number; y: number };
  anchorId: string;
  relative: { x: number; y: number };
  rect: Rect;
  scrollContainers: { anchorId: string; x: number; y: number }[];
  graphTransform: string | null;
  view: string;
}
export interface CalibrationResult {
  completedAt: string;
  width: number;
  height: number;
  points: number;
  samplesPerPoint: number;
  validationErrorPx: number;
  validationSamples: number;
}
export interface GazeSession {
  schemaVersion: 1;
  id: string;
  startedAt: string;
  endedAt: string | null;
  activeMs: number;
  calibration: CalibrationResult | null;
  events: { at: string; type: string }[];
  samples: GazeSample[];
}
