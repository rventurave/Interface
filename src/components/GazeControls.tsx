import { useGazeTracker } from '../hooks/useGazeTracker';

export default function GazeControls() {
  const gaze = useGazeTracker();
  const btn = 'rounded bg-black px-3 py-1 text-white';

  return (
    <div className="fixed bottom-3 right-3 z-[100000] flex gap-2 text-sm">
      {!gaze.active ? (
        <button className={btn} onClick={gaze.start}>
          Iniciar eye tracking
        </button>
      ) : (
        <>
          <button className={btn} onClick={gaze.toggleRecording}>
            {gaze.recording ? 'Detener grabación' : 'Grabar'}
          </button>
          <button className={btn} onClick={gaze.exportCsv}>
            Exportar CSV
          </button>
          <button className={btn} onClick={gaze.stop}>
            Apagar
          </button>
        </>
      )}
    </div>
  );
}
