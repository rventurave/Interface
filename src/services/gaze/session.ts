import type { GazeSession, CalibrationResult } from './types';

export function createSession(calibration: CalibrationResult | null = null): GazeSession {
  return {
    schemaVersion: 1, id: crypto.randomUUID(), startedAt: new Date().toISOString(),
    endedAt: null, activeMs: 0, calibration, samples: [], events: [],
  };
}
export function filename(session: GazeSession, extension: string) {
  return `mirada_${session.startedAt.replace(/[:.]/g, '-')}_${session.id}_${Date.now()}.${extension}`;
}
export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = name; link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function sessionCsv(session: GazeSession) {
  const header = 'session_id,timestamp,elapsed_ms,x,y,dwell_ms,anchor_id,relative_x,relative_y,viewport_width,viewport_height,scroll_x,scroll_y,view';
  const rows = session.samples.map(s => [s.sessionId, s.timestamp, s.elapsedMs, s.x, s.y, s.dwellMs, s.anchorId, s.relative.x, s.relative.y, s.viewport.width, s.viewport.height, s.scroll.x, s.scroll.y, s.view].map(value => `"${String(value).replace(/"/g, '""')}"`).join(','));
  return [header, ...rows].join('\r\n');
}
