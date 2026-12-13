import { useEffect, useState } from 'react';
import { useGazeTracker } from '../hooks/useGazeTracker';
import { downloadBlob, filename, sessionCsv } from '../services/gaze/session';
import { exportPng } from '../services/gaze/export';
import type { TrackingStatus } from '../services/gaze/types';
import Calibration from './gaze/Calibration';
import HeatmapOverlay from './gaze/HeatmapOverlay';
import './gaze/gaze.css';

const LABELS: Record<TrackingStatus, string> = {
  idle: 'Sin iniciar', starting: 'Preparando cámara', calibrating: 'Calibración',
  recording: 'Registrando', paused: 'En pausa', finished: 'Finalizado',
};
const duration = (ms: number) => {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
};

export default function GazeControls() {
  const gaze = useGazeTracker();
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<'reset' | 'start' | null>(null);
  const available = !['idle', 'finished', 'starting'].includes(gaze.status);
  const count = gaze.stats.count;

  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if (e.altKey && e.shiftKey && e.code === 'KeyE') {
        e.preventDefault(); setHidden(h => !h); setOpen(false);
      }
      if (e.key === 'Escape') { setOpen(false); setConfirm(null); }
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);
  useEffect(() => {
    if (gaze.status === 'recording') { setOpen(false); setConfirm(null); }
  }, [gaze.status, gaze.revision]);

  const begin = () => {
    if (gaze.hasUndownloaded()) setConfirm('start');
    else void gaze.start();
  };
  const restart = () => {
    if (gaze.hasUndownloaded()) setConfirm('reset');
    else void gaze.reset();
  };
  const download = async (format: 'png' | 'csv' | 'json') => {
    if (busy) return;
    setBusy(true); gaze.setError(''); gaze.beginExport();
    const session = gaze.snapshot();
    try {
      if (!session?.samples.length) throw new Error('Todavía no hay muestras oculares para exportar.');
      let blob: Blob;
      if (format === 'png') blob = await exportPng(session);
      else if (format === 'csv') blob = new Blob(['\uFEFF', sessionCsv(session)], { type: 'text/csv;charset=utf-8' });
      else blob = new Blob([JSON.stringify({ ...session,
        exportedAt: new Date().toISOString(),
        notes: {
          coordinates: 'x/y in CSS viewport pixels at capture time; relative coordinates anchored to elements',
          dwell: 'milliseconds between valid predictions, capped at 250ms; gaps excluded',
          heatmap: 'relative Gaussian density weighted by dwell; current mounted elements only in PNG',
          privacy: 'local processing; no camera recordings stored or uploaded',
        },
      }, null, 2)], { type: 'application/json' });
      downloadBlob(blob, filename(session, format));
      gaze.endExport(session.samples.length);
    } catch (error) {
      gaze.endExport(null);
      gaze.setError(error instanceof Error ? error.message : 'No se pudo descargar el archivo.');
    } finally { setBusy(false); }
  };

  return (
    <>
      {gaze.status === 'calibrating' && <Calibration gaze={gaze} />}
      {gaze.heatVisible && <HeatmapOverlay gaze={gaze} />}
      <div className="gaze-admin" data-gaze-ignore data-html2canvas-ignore>
        {!hidden && <button type="button" className="gaze-launcher" aria-label="Panel de evaluación ocular" aria-expanded={open}
          aria-controls="gaze-panel" title="Evaluación ocular · Alt+Shift+E para ocultar" onClick={() => setOpen(o => !o)}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />
          </svg>
        </button>}
        {open && !hidden && <section id="gaze-panel" className="gaze-panel" aria-label="Administración del seguimiento ocular">
          <div className="gaze-panel-heading"><h2>Evaluación ocular</h2><button aria-label="Cerrar panel" onClick={() => { setOpen(false); setConfirm(null); }}>×</button></div>
          <div className="gaze-stats">
            <span>{LABELS[gaze.status]}</span><span>{duration(gaze.stats.activeMs)}</span><span>{count.toLocaleString('es')} muestras</span>
          </div>
          {gaze.session.current && <p className="gaze-session-id" title={gaze.session.current.id}>Sesión {gaze.session.current.id.slice(0, 8)}</p>}
          {gaze.status === 'recording' && !gaze.stats.face && <p className="gaze-help">Esperando detección de ojos. No se registran muestras sin detección.</p>}
          {gaze.error && <p className="gaze-error" role="status">{gaze.error}</p>}
          {['idle', 'finished'].includes(gaze.status) && <>
            <p className="gaze-help">La cámara estima la mirada en este navegador. No se graba ni se envía video. Los datos se conservan solo hasta cerrar o recargar la página.</p>
            <label className="gaze-consent"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} /> Acepto usar la cámara y registrar mi mirada para esta evaluación.</label>
            <button className="gaze-primary" disabled={!consent || busy} onClick={begin}>Iniciar seguimiento</button>
          </>}
          {gaze.status === 'starting' && <p className="gaze-help">Autoriza el acceso a la cámara en el navegador. Se abrirá la calibración antes de registrar.</p>}
          {available && <div className="gaze-actions">
            <button disabled={busy || gaze.status === 'calibrating'} onClick={() => void gaze.recalibrate()}>Calibrar</button>
            <button disabled={busy || !gaze.calibrated() || gaze.heatVisible || gaze.status === 'calibrating'} onClick={() => void gaze.togglePause()}>{gaze.status === 'recording' ? 'Pausar' : 'Reanudar'}</button>
          </div>}
          <button disabled={!count || busy || gaze.status === 'calibrating' || gaze.status === 'starting'} onClick={gaze.toggleHeat}>{gaze.heatVisible ? 'Ocultar mapa de calor' : 'Visualizar mapa de calor'}</button>
          {gaze.heatVisible && <>
            <div className="gaze-legend" aria-label="Azul: muy baja; verde: baja; amarillo: media; naranja: alta; rojo: muy alta" />
            <div className="gaze-legend-labels"><span>Muy baja</span><span>Muy alta</span></div>
          </>}
          <div className="gaze-downloads">
            <button disabled={!count || busy || gaze.status === 'calibrating'} onClick={() => void download('png')}>Descargar mapa PNG</button>
            <button disabled={!count || busy || gaze.status === 'calibrating'} onClick={() => void download('csv')}>CSV</button>
            <button disabled={!count || busy || gaze.status === 'calibrating'} onClick={() => void download('json')}>JSON</button>
          </div>
          {busy && <p className="gaze-help">Preparando archivo…</p>}
          {count > 0 && <p className="gaze-help">El PNG incluye el contenido actual y el chat expandido. CSV y JSON conservan todas las muestras, incluidas otras vistas.</p>}
          {gaze.status === 'paused' && gaze.calibrated() && <p className="gaze-help">La revisión y las descargas pausan el registro. Oculta el mapa y pulsa Reanudar para continuar.</p>}
          {available && <button disabled={busy || !gaze.calibrated() || gaze.status === 'calibrating'} onClick={restart}>Reiniciar seguimiento</button>}
          {!['idle', 'finished'].includes(gaze.status) && <button disabled={busy} onClick={gaze.stop}>Finalizar seguimiento</button>}
          {confirm && <div className="gaze-confirm" role="group" aria-label="Confirmar eliminación de datos">
            <p>Hay datos sin descargar. {confirm === 'reset' ? 'Reiniciar' : 'Iniciar otra sesión'} eliminará únicamente la sesión ocular anterior. La conversación se conserva.</p>
            <div className="gaze-actions"><button onClick={() => setConfirm(null)}>Conservar datos</button><button className="gaze-danger" onClick={() => {
              const action = confirm; setConfirm(null);
              if (action === 'reset') void gaze.reset(); else void gaze.start();
            }}>Eliminar e iniciar</button></div>
          </div>}
          <button className="gaze-hide" onClick={() => { setHidden(true); setOpen(false); }}>Ocultar controles · Alt+Shift+E</button>
        </section>}
      </div>
    </>
  );
}
