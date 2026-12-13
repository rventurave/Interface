export interface Prediction { x: number; y: number; eyeFeatures?: unknown }
interface Tracker {
  getEyePatches: (...args: unknown[]) => Promise<unknown>;
}
interface WebGazer {
  params: Record<string, unknown>;
  begin: () => Promise<unknown>;
  end: () => void;
  pause: () => void;
  resume: () => Promise<unknown>;
  clearData: () => Promise<void>;
  saveDataAcrossSessions: (save: boolean) => void;
  removeMouseEventListeners: () => void;
  setGazeListener: (listener: (data: Prediction | null, time: number) => void) => void;
  clearGazeListener: () => void;
  recordScreenPosition: (x: number, y: number, type: string) => void;
  getTracker: () => Tracker;
}
declare global { interface Window { webgazer?: WebGazer } }
let loading: Promise<WebGazer> | null = null;
function loadEngine() {
  if (window.webgazer) return Promise.resolve(window.webgazer);
  if (!loading) loading = new Promise<WebGazer>((resolve, reject) => {
    const script = document.createElement('script');
    const timer = window.setTimeout(() => fail(), 20000);
    const fail = () => {
      clearTimeout(timer); loading = null; script.remove();
      reject(new Error('No se pudo cargar el motor ocular. Comprueba los archivos del proyecto y vuelve a intentar.'));
    };
    script.src = `${import.meta.env.BASE_URL}vendor/gaze/webgazer.js`;
    script.onload = () => {
      clearTimeout(timer);
      if (window.webgazer) resolve(window.webgazer); else fail();
    };
    script.onerror = fail;
    document.head.appendChild(script);
  });
  return loading;
}

export class GazeEngine {
  private wg: WebGazer | null = null;
  private streams = new Set<MediaStream>();
  private generation = 0;
  private faceAt = -Infinity;
  private wrappedTracker: Tracker | null = null;
  private guard: (() => void) | null = null;
  private observer: MutationObserver | null = null;
  private pendingInitialization: Promise<unknown> | null = null;
  private endedHandlers = new Map<MediaStreamTrack, () => void>();

  faceFresh() { return performance.now() - this.faceAt < 500; }

  async start(listener: (prediction: Prediction | null) => void, onEnded: () => void) {
    if (this.pendingInitialization) {
      throw new Error('El inicio anterior de la cámara todavía se está cerrando. Espera unos segundos y vuelve a intentar.');
    }
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      throw new Error('La cámara requiere HTTPS o localhost y un navegador compatible.');
    }
    const generation = ++this.generation;
    const wg = await loadEngine();
    if (generation !== this.generation) return;
    this.wg = wg;
    Object.assign(wg.params, {
      faceMeshSolutionPath: new URL(`${import.meta.env.BASE_URL}vendor/gaze/mediapipe/face_mesh`, location.origin).href,
      showVideo: false, showVideoPreview: false, showFaceOverlay: false,
      showFaceFeedbackBox: false, showGazeDot: false, storingPoints: false,
      camConstraints: { audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } },
    });
    wg.saveDataAcrossSessions(false);
    await wg.clearData();
    if (generation !== this.generation) return;
    const tracker = wg.getTracker();
    if (this.wrappedTracker !== tracker) {
      const original = tracker.getEyePatches.bind(tracker);
      tracker.getEyePatches = async (...args) => {
        const features = await original(...args);
        this.faceAt = features ? performance.now() : -Infinity;
        return features;
      };
      this.wrappedTracker = tracker;
    }
    wg.setGazeListener(data => {
      wg.removeMouseEventListeners();
      if (generation === this.generation) listener(data);
    });
    // WebGazer installs automatic mouse training internally during begin().
    // This earlier capture listener removes it before it can see any event.
    this.guard = () => wg.removeMouseEventListeners();
    document.addEventListener('click', this.guard, true);
    document.addEventListener('mousemove', this.guard, true);
    this.observer = new MutationObserver(() => this.hideCameraElements());
    this.observer.observe(document.body, { childList: true });
    // Retain every acquired stream even if model initialization fails or the
    // permission prompt resolves after cancellation. Restore the browser API.
    const originalGetUserMedia = navigator.mediaDevices.getUserMedia;
    const capture = async (constraints: MediaStreamConstraints) => {
      const stream = await originalGetUserMedia.call(navigator.mediaDevices, constraints);
      if (generation !== this.generation) {
        stream.getTracks().forEach(track => track.stop());
        throw new DOMException('Inicio cancelado', 'AbortError');
      }
      this.streams.add(stream);
      stream.getTracks().forEach(track => {
        this.endedHandlers.set(track, onEnded);
        track.addEventListener('ended', onEnded, { once: true });
      });
      return stream;
    };
    navigator.mediaDevices.getUserMedia = capture;
    let timer = 0;
    try {
      const begin = wg.begin();
      this.pendingInitialization = begin;
      // Always clean up late completion after timeout/cancellation.
      void begin.then(() => {
        this.pendingInitialization = null;
        if (generation !== this.generation) this.release();
      }, () => { this.pendingInitialization = null; });
      await Promise.race([begin, new Promise<never>((_, reject) => {
        timer = window.setTimeout(() => reject(new Error('La cámara o el modelo no respondió. Revisa el permiso y vuelve a intentar.')), 45000);
      })]);
      if (generation !== this.generation) return;
      wg.removeMouseEventListeners();
      this.hideCameraElements();
    } catch (error) {
      this.stop();
      throw error;
    } finally {
      clearTimeout(timer);
      if (navigator.mediaDevices.getUserMedia === capture) navigator.mediaDevices.getUserMedia = originalGetUserMedia;
    }
  }

  private hideCameraElements() {
    document.querySelectorAll<HTMLElement>('[id^="webgazer"]').forEach(el => {
      el.setAttribute('data-html2canvas-ignore', 'true');
      el.setAttribute('data-gaze-ignore', 'true');
      el.setAttribute('aria-hidden', 'true');
    });
  }

  train(x: number, y: number) {
    if (!this.faceFresh()) return false;
    this.wg?.recordScreenPosition(x, y, 'click');
    return true;
  }
  async clearCalibration() { await this.wg?.clearData(); }
  pause() { this.wg?.pause(); }
  async resume() { await this.wg?.resume(); }
  private release() {
    this.endedHandlers.forEach((handler, track) => track.removeEventListener('ended', handler));
    this.endedHandlers.clear();
    this.streams.forEach(stream => stream.getTracks().forEach(track => track.stop()));
    this.streams.clear();
    this.wg?.clearGazeListener();
    this.wg?.removeMouseEventListeners();
    this.wg?.pause();
    try { this.wg?.end(); } catch { /* init may not have inserted its elements yet */ }
    document.querySelectorAll('[id^="webgazer"]').forEach(el => el.remove());
  }
  stop() {
    this.generation++;
    this.faceAt = -Infinity;
    this.release();
    this.observer?.disconnect(); this.observer = null;
    if (this.guard) {
      document.removeEventListener('click', this.guard, true);
      document.removeEventListener('mousemove', this.guard, true);
      this.guard = null;
    }
  }
}

export function cameraError(error: unknown) {
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError') return 'Permiso de cámara denegado. Habilítalo en el navegador y vuelve a iniciar.';
    if (error.name === 'NotFoundError') return 'No se encontró una cámara. Conecta una y vuelve a intentar.';
    if (error.name === 'NotReadableError') return 'La cámara está ocupada o no está disponible. Cierra otras aplicaciones que la estén usando.';
  }
  return error instanceof Error ? error.message : 'No se pudo iniciar el seguimiento ocular.';
}
