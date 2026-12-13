import { useEffect, useRef, useState } from 'react';
import type { GazeTracker } from '../../hooks/useGazeTracker';

const POINTS = [
  [10, 20], [50, 20], [90, 20], [10, 50], [50, 50],
  [90, 50], [10, 85], [50, 85], [90, 85],
];
const CHECKS = [[25, 35], [75, 65], [50, 50]];
const CLICKS = 5;

export default function Calibration({ gaze }: { gaze: GazeTracker }) {
  const [point, setPoint] = useState(0);
  const [clicks, setClicks] = useState(0);
  const [phase, setPhase] = useState<'training' | 'validation' | 'result'>('training');
  const [check, setCheck] = useState(0);
  const [message, setMessage] = useState('');
  const [errorPx, setErrorPx] = useState<number | null>(null);
  const errors = useRef<number[]>([]);
  const observations = useRef([0, 0, 0]);
  const dialog = useRef<HTMLDivElement>(null);
  const lastClick = useRef(0);
  const dimensions = useRef({ width: innerWidth, height: innerHeight });
  const gazeRef = useRef(gaze); gazeRef.current = gaze;
  const maximumError = Math.max(100, Math.hypot(dimensions.current.width, dimensions.current.height) * 0.12);

  useEffect(() => {
    const active = dialog.current?.querySelector<HTMLButtonElement>('button.is-current, button.gaze-primary, button.gaze-calibration-cancel');
    active?.focus({ preventScroll: true });
  }, [point, phase]);

  useEffect(() => {
    const resize = () => {
      dimensions.current = { width: innerWidth, height: innerHeight };
      setPoint(0); setClicks(0); setPhase('training'); setCheck(0);
      errors.current = []; observations.current = [0, 0, 0]; setErrorPx(null);
      setMessage('Cambió la ventana. Repite la calibración con el nuevo tamaño.');
      void gazeRef.current.engine.current!.clearCalibration();
    };
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  useEffect(() => {
    if (phase !== 'validation') return;
    const started = performance.now();
    let lastPrediction = 0;
    const timer = window.setInterval(() => {
      const now = performance.now();
      const latest = gazeRef.current.latest.current;
      if (now - started > 700 && latest && latest.at > lastPrediction && now - latest.at < 300 && gazeRef.current.engine.current!.faceFresh()) {
        lastPrediction = latest.at;
        observations.current[check]++;
        errors.current.push(Math.hypot(
          latest.prediction.x - innerWidth * CHECKS[check][0] / 100,
          latest.prediction.y - innerHeight * CHECKS[check][1] / 100,
        ));
      }
      if (now - started >= 2200) {
        clearInterval(timer);
        if (check < CHECKS.length - 1) setCheck(c => c + 1);
        else {
          const values = errors.current;
          setErrorPx(observations.current.every(count => count >= 4) ? values.reduce((sum, value) => sum + value, 0) / values.length : null);
          setPhase('result');
        }
      }
    }, 80);
    return () => clearInterval(timer);
  }, [phase, check]);

  const train = (index: number, button: HTMLButtonElement) => {
    if (index !== point || performance.now() - lastClick.current < 220) return;
    const rect = button.getBoundingClientRect();
    if (!gaze.engine.current!.train(rect.left + rect.width / 2, rect.top + rect.height / 2)) {
      setMessage('No se detectan los ojos. Mira a la cámara, mejora la iluminación y vuelve a intentar.');
      return;
    }
    lastClick.current = performance.now();
    setMessage('');
    if (clicks + 1 < CLICKS) setClicks(c => c + 1);
    else if (point < POINTS.length - 1) { setPoint(p => p + 1); setClicks(0); }
    else { errors.current = []; observations.current = [0, 0, 0]; setPhase('validation'); }
  };
  const passed = errorPx !== null && errorPx <= maximumError;
  return (
    <div ref={dialog} className="gaze-calibration" data-gaze-ignore data-html2canvas-ignore role="dialog" aria-modal="true" aria-labelledby="calibration-title"
      onKeyDown={event => {
        if (event.key === 'Escape') { event.stopPropagation(); gaze.cancelCalibration(); }
        if (event.key === 'Tab') {
          const buttons = [...dialog.current!.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
          const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
          const next = event.shiftKey ? (index <= 0 ? buttons.length - 1 : index - 1) : (index + 1) % buttons.length;
          event.preventDefault(); buttons[next]?.focus();
        }
      }}>
      <div className="gaze-calibration-heading">
        <h2 id="calibration-title">Calibración ocular</h2>
        <p>{phase === 'training'
          ? `Mira el punto activo y púlsalo ${CLICKS} veces despacio. Punto ${point + 1} de 9 · ${clicks}/${CLICKS}`
          : phase === 'validation' ? 'Mantén la cabeza quieta y mira el punto sin hacer clic.' : 'Comprobación de la calibración'}</p>
        {message && <p className="gaze-error" role="status">{message}</p>}
      </div>
      {phase === 'training' && POINTS.map(([x, y], i) => (
        <button key={i} type="button" className={`gaze-calibration-point ${i === point ? 'is-current' : ''}`}
          style={{ left: `${x}%`, top: `${y}%` }} disabled={i !== point}
          aria-label={`Punto ${i + 1}, ${i === point ? clicks : i < point ? CLICKS : 0} de ${CLICKS}`}
          onClick={e => train(i, e.currentTarget)}>{i < point ? '✓' : i + 1}</button>
      ))}
      {phase === 'validation' && <div className="gaze-calibration-point is-current" style={{ left: `${CHECKS[check][0]}%`, top: `${CHECKS[check][1]}%` }} aria-label="Punto de validación">+</div>}
      {phase === 'result' && <div className="gaze-calibration-result">
        <p>{errorPx === null ? 'No hubo suficientes predicciones válidas. Comprueba la iluminación y la posición de la cámara.'
          : `Error medio estimado: ${Math.round(errorPx)} px (límite: ${Math.round(maximumError)} px).`}</p>
        <p>{passed ? 'Calibración completada. Al comenzar se ocultarán todos los elementos de seguimiento.' : 'La precisión es insuficiente. Repite la calibración antes de comenzar.'}</p>
        {passed && <button className="gaze-primary" onClick={() => gaze.completeCalibration({
          completedAt: new Date().toISOString(), ...dimensions.current, points: 9, samplesPerPoint: CLICKS,
          validationErrorPx: errorPx!, validationSamples: errors.current.length,
        })}>Comenzar sesión</button>}
        <button onClick={() => {
          setPoint(0); setClicks(0); setCheck(0); setPhase('training'); setErrorPx(null); errors.current = []; observations.current = [0, 0, 0];
          void gaze.engine.current!.clearCalibration();
        }}>Repetir calibración</button>
      </div>}
      <button className="gaze-calibration-cancel" onClick={gaze.cancelCalibration}>Cancelar calibración</button>
    </div>
  );
}
