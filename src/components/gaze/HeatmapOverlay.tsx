import { useEffect, useRef } from 'react';
import type { GazeTracker } from '../../hooks/useGazeTracker';
import { projectSamples } from '../../services/gaze/coordinates';
import { drawHeatmap } from '../../services/gaze/heatmap';

export default function HeatmapOverlay({ gaze }: { gaze: GazeTracker }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const session = gaze.session;
  useEffect(() => {
    let frame = 0;
    const paint = () => {
      frame = 0;
      if (canvas.current) drawHeatmap(canvas.current, innerWidth, innerHeight, projectSamples(session.current?.samples ?? [], document));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(paint); };
    schedule();
    window.addEventListener('scroll', schedule, true);
    window.addEventListener('resize', schedule);
    // Changes in messages and React Flow transforms also move the anchors.
    const observer = new MutationObserver(schedule);
    const app = document.querySelector('[data-gaze-app]');
    if (app) observer.observe(app, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
    return () => {
      cancelAnimationFrame(frame); observer.disconnect();
      window.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
    };
  }, [session, gaze.revision]);
  return <canvas ref={canvas} className="gaze-heatmap" data-gaze-ignore data-html2canvas-ignore aria-hidden="true" />;
}
