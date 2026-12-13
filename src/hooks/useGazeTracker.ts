import { useCallback, useEffect, useRef, useState } from 'react';
import { cameraError, GazeEngine, type Prediction } from '../services/gaze/engine';
import { locateSample } from '../services/gaze/coordinates';
import { createSession } from '../services/gaze/session';
import type { CalibrationResult, GazeSession, TrackingStatus } from '../services/gaze/types';

export function useGazeTracker() {
  const engine = useRef<GazeEngine>();
  if (!engine.current) engine.current = new GazeEngine();
  const session = useRef<GazeSession | null>(null);
  const statusRef = useRef<TrackingStatus>('idle');
  const [status, setStatus] = useState<TrackingStatus>('idle');
  const [error, setError] = useState('');
  const [heatVisible, setHeatVisible] = useState(false);
  const [stats, setStats] = useState({ count: 0, activeMs: 0, face: false });
  const [revision, setRevision] = useState(0);
  const latest = useRef<{ prediction: Prediction; at: number } | null>(null);
  const calibration = useRef<CalibrationResult | null>(null);
  const lastSampleAt = useRef(0);
  const lastTickAt = useRef(performance.now());
  const downloaded = useRef(0);
  const exporting = useRef(false);
  const heatRef = useRef(false);
  const mounted = useRef(true);
  const startToken = useRef(0);
  const setTrackingStatus = useCallback((next: TrackingStatus) => {
    const now = performance.now();
    if (statusRef.current === 'recording' && !document.hidden && session.current) {
      session.current.activeMs += now - lastTickAt.current;
    }
    statusRef.current = next;
    lastSampleAt.current = 0;
    lastTickAt.current = now;
    if (mounted.current) setStatus(next);
  }, []);
  const event = (type: string) => session.current?.events.push({ at: new Date().toISOString(), type });

  const onPrediction = useCallback((prediction: Prediction | null) => {
    const now = performance.now();
    latest.current = prediction && Number.isFinite(prediction.x) && Number.isFinite(prediction.y)
      ? { prediction, at: now } : null;
    if (statusRef.current !== 'recording' || heatRef.current || exporting.current || document.hidden || !session.current) {
      lastSampleAt.current = 0; return;
    }
    if (!prediction || !engine.current!.faceFresh() || !Number.isFinite(prediction.x) || !Number.isFinite(prediction.y)) {
      lastSampleAt.current = 0; return;
    }
    if (now - lastSampleAt.current < 60) return;
    const { x, y } = prediction;
    if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) { lastSampleAt.current = 0; return; }
    const location = locateSample(x, y);
    if (!location) { lastSampleAt.current = 0; return; }
    const delta = lastSampleAt.current ? now - lastSampleAt.current : 0;
    const dwellMs = delta <= 250 ? delta : 0;
    lastSampleAt.current = now;
    session.current.samples.push({
      ...location, sessionId: session.current.id, timestamp: new Date().toISOString(),
      elapsedMs: Date.now() - Date.parse(session.current.startedAt), x, y, dwellMs,
      viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio },
      scroll: { x: scrollX, y: scrollY },
    });
  }, []);

  const stop = useCallback(() => {
    startToken.current++;
    event('finished');
    if (session.current) session.current.endedAt = new Date().toISOString();
    setTrackingStatus('finished');
    engine.current!.stop();
    latest.current = null;
  }, [setTrackingStatus]);

  useEffect(() => {
    mounted.current = true;
    const tick = () => {
      const now = performance.now();
      if (statusRef.current === 'recording' && !document.hidden && !exporting.current && session.current) {
        session.current.activeMs += now - lastTickAt.current;
      }
      lastTickAt.current = now;
      const next = { count: session.current?.samples.length ?? 0, activeMs: session.current?.activeMs ?? 0, face: engine.current!.faceFresh() };
      setStats(previous => previous.count === next.count && previous.activeMs === next.activeMs && previous.face === next.face ? previous : next);
    };
    const interval = window.setInterval(tick, 500);
    const visibility = () => {
      lastSampleAt.current = 0; lastTickAt.current = performance.now();
      event(document.hidden ? 'tab-hidden' : 'tab-visible');
    };
    const resize = () => {
      lastSampleAt.current = 0;
      if (statusRef.current === 'recording' || statusRef.current === 'paused') {
        setTrackingStatus('paused');
        engine.current!.pause();
        setError('Cambió el tamaño de la ventana. Recalibra antes de continuar para mantener la precisión.');
        calibration.current = null;
        event('resize-needs-calibration');
      }
    };
    const pagehide = () => engine.current!.stop();
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('resize', resize);
    window.addEventListener('pagehide', pagehide);
    return () => {
      mounted.current = false;
      startToken.current++;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pagehide', pagehide);
      engine.current!.stop();
    };
  }, [setTrackingStatus]);

  const start = async () => {
    if (statusRef.current === 'starting' || statusRef.current === 'recording') return;
    const token = ++startToken.current;
    setError(''); setTrackingStatus('starting');
    heatRef.current = false; setHeatVisible(false);
    try {
      await engine.current!.start(onPrediction, () => {
        stop(); setError('La cámara se desconectó o se retiró el permiso. Los datos recogidos siguen disponibles.');
      });
      if (token !== startToken.current || (statusRef.current as TrackingStatus) !== 'starting') return;
      calibration.current = null;
      setTrackingStatus('calibrating');
    } catch (cause) {
      if (mounted.current && token === startToken.current) { setError(cameraError(cause)); setTrackingStatus('finished'); }
    }
  };

  const recalibrate = async () => {
    if (statusRef.current === 'starting' || statusRef.current === 'idle' || statusRef.current === 'finished') return;
    setTrackingStatus('calibrating');
    heatRef.current = false; setHeatVisible(false); setError('');
    calibration.current = null; latest.current = null;
    try { await engine.current!.clearCalibration(); await engine.current!.resume(); }
    catch (cause) { setError(cameraError(cause)); setTrackingStatus('paused'); }
    event('calibration-started');
  };

  const completeCalibration = (result: CalibrationResult) => {
    calibration.current = result;
    if (!session.current || session.current.endedAt) {
      session.current = createSession(result); downloaded.current = 0;
    }
    session.current.calibration = result;
    event('calibration-completed');
    setError(''); setTrackingStatus('recording');
    setRevision(r => r + 1);
  };
  const cancelCalibration = () => {
    setTrackingStatus('paused'); engine.current!.pause();
    setError('Calibración pendiente. Completa los 9 puntos antes de registrar.');
  };
  const togglePause = async () => {
    if (statusRef.current === 'recording') {
      setTrackingStatus('paused'); engine.current!.pause(); event('paused');
    } else if (statusRef.current === 'paused' && calibration.current && !heatRef.current) {
      try {
        await engine.current!.resume();
        setTrackingStatus('recording'); event('resumed');
      } catch (cause) { setError(cameraError(cause)); }
    }
  };
  const toggleHeat = () => {
    const next = !heatRef.current;
    heatRef.current = next; setHeatVisible(next);
    if (next && statusRef.current === 'recording') {
      setTrackingStatus('paused'); engine.current!.pause(); event('review-started');
    }
    setRevision(r => r + 1);
  };
  const reset = async () => {
    const result = calibration.current;
    if (!result || statusRef.current === 'finished' || statusRef.current === 'idle') return;
    setTrackingStatus('paused');
    engine.current!.pause();
    heatRef.current = false; setHeatVisible(false);
    session.current = createSession(result); downloaded.current = 0;
    lastSampleAt.current = 0;
    setStats({ count: 0, activeMs: 0, face: engine.current!.faceFresh() });
    setError(''); setRevision(r => r + 1);
    try { await engine.current!.resume(); setTrackingStatus('recording'); }
    catch (cause) { setError(cameraError(cause)); setTrackingStatus('paused'); }
  };
  const snapshot = () => session.current ? { ...session.current, samples: [...session.current.samples], events: [...session.current.events] } : null;
  const beginExport = () => {
    exporting.current = true; lastSampleAt.current = 0;
    if (statusRef.current === 'recording') {
      setTrackingStatus('paused'); engine.current!.pause(); event('export-paused');
    }
  };
  const endExport = (count: number | null) => {
    exporting.current = false;
    if (count !== null) downloaded.current = Math.max(downloaded.current, count);
  };

  return {
    status, error, setError, stats, heatVisible, revision, session, latest, engine,
    start, stop, recalibrate, completeCalibration, cancelCalibration, togglePause,
    toggleHeat, reset, snapshot, beginExport, endExport,
    hasUndownloaded: () => (session.current?.samples.length ?? 0) > downloaded.current,
    calibrated: () => !!calibration.current,
  };
}
export type GazeTracker = ReturnType<typeof useGazeTracker>;
