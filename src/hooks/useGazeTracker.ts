import { useCallback, useRef, useState } from 'react';

declare global {
  interface Window { webgazer: any }
}

export interface GazeSample {
  t: number; x: number; y: number;
  scrollY: number; vw: number; vh: number; aoi: string | null;
}

export function useGazeTracker() {
  const [active, setActive] = useState(false);
  const [recording, setRecording] = useState(false);
  const samples = useRef<GazeSample[]>([]);
  const recordingRef = useRef(false);
  const dot = useRef<HTMLDivElement | null>(null);

  const start = useCallback(async () => {
    const wg = window.webgazer;
    if (!wg) { console.error('WebGazer no cargó'); return; }

    wg.params.faceMeshSolutionPath =
      'https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@0.4.1633559619';
    wg.saveDataAcrossSessions(false);

    // Punto rojo (se mueve sin re-renderizar React)
    const d = document.createElement('div');
    d.style.cssText =
      'position:fixed;width:20px;height:20px;border-radius:50%;background:red;' +
      'opacity:.6;pointer-events:none;z-index:99999;display:none';
    document.body.appendChild(d);
    dot.current = d;

    wg.setGazeListener((data: any, t: number) => {
      if (!data) return;
      d.style.display = 'block';
      d.style.left = data.x - 10 + 'px';
      d.style.top = data.y - 10 + 'px';
      if (!recordingRef.current) return;
      const el = document.elementFromPoint(data.x, data.y);
      const aoi = el?.closest('[data-aoi]')?.getAttribute('data-aoi') ?? null;
      samples.current.push({
        t, x: data.x, y: data.y, scrollY: window.scrollY,
        vw: window.innerWidth, vh: window.innerHeight, aoi,
      });
    });

    await wg.begin();
    wg.showVideo(true);

    // Entrenar solo con clics, no con el movimiento del mouse
    setTimeout(() => wg.removeMouseEventListeners(), 2000);
    document.addEventListener('click', (e) =>
      window.webgazer.recordScreenPosition(e.clientX, e.clientY, 'click'));

    setActive(true);
  }, []);

  const stop = useCallback(() => {
    window.webgazer?.end();
    dot.current?.remove();
    setActive(false);
    setRecording(false);
    recordingRef.current = false;
  }, []);

  const toggleRecording = useCallback(() => {
    recordingRef.current = !recordingRef.current;
    setRecording(recordingRef.current);
  }, []);

  const exportCsv = useCallback(() => {
    const rows = ['t,x,y,scrollY,vw,vh,aoi',
      ...samples.current.map(s =>
        [s.t, s.x, s.y, s.scrollY, s.vw, s.vh, s.aoi ?? ''].join(','))];
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([rows.join('\n')], { type: 'text/csv' }));
    a.download = 'gaze.csv';
    a.click();
  }, []);

  return { active, recording, start, stop, toggleRecording, exportCsv };
}
