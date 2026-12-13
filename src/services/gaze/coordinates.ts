import type { GazeSample } from './types';

// IDs belong to DOM elements, not screen positions. A removed message never
// inherits another message's heat. Attributes also survive the export clone.
let nextAnchor = 0;
export function anchorId(element: Element) {
  if (!element.getAttribute('data-gaze-anchor')) {
    element.setAttribute('data-gaze-anchor', `gaze-${++nextAnchor}`);
  }
  return element.getAttribute('data-gaze-anchor')!;
}

export function locateSample(x: number, y: number) {
  let element = document.elementFromPoint(x, y);
  if (!element || element.closest('[data-gaze-ignore], [id^="webgazer"]')) return null;
  if (!element.closest('[data-gaze-app]')) return null;
  // Node bounds follow React Flow transforms; message bounds follow chat scroll.
  element = element.closest('.react-flow__node, .conversation-message') ?? element;
  if (element instanceof SVGElement) element = element.closest('svg') ?? element;
  const rect = element.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const scrollContainers: GazeSample['scrollContainers'] = [];
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    if (parent.scrollHeight > parent.clientHeight || parent.scrollWidth > parent.clientWidth) {
      scrollContainers.push({ anchorId: anchorId(parent), x: parent.scrollLeft, y: parent.scrollTop });
    }
  }
  return {
    anchorId: anchorId(element),
    relative: { x: (x - rect.left) / rect.width, y: (y - rect.top) / rect.height },
    rect: { x: rect.left, y: rect.top, width: rect.width, height: rect.height },
    scrollContainers,
    graphTransform: element.closest('.react-flow__viewport')?.getAttribute('style') ?? null,
    view: element.closest('[data-gaze-view]')?.getAttribute('data-gaze-view') ?? 'main',
  };
}

export interface ProjectedPoint { x: number; y: number; weight: number }
export function projectSamples(samples: readonly GazeSample[], doc: Document, fullPage = false) {
  const win = doc.defaultView!;
  const elements = new Map<string, Element>();
  doc.querySelectorAll('[data-gaze-anchor]').forEach(el => elements.set(el.getAttribute('data-gaze-anchor')!, el));
  const cache = new Map<string, { rect: DOMRect; clips: DOMRect[] } | null>();
  const points: ProjectedPoint[] = [];
  for (const sample of samples) {
    if (!sample.dwellMs) continue;
    if (!cache.has(sample.anchorId)) {
      const el = elements.get(sample.anchorId);
      if (!el || !el.getClientRects().length || win.getComputedStyle(el).visibility === 'hidden') {
        cache.set(sample.anchorId, null);
      } else {
        const clips: DOMRect[] = [];
        for (let p = el.parentElement; p; p = p.parentElement) {
          const style = win.getComputedStyle(p);
          if (/(auto|scroll|hidden|clip)/.test(`${style.overflowX} ${style.overflowY}`)) clips.push(p.getBoundingClientRect());
        }
        cache.set(sample.anchorId, { rect: el.getBoundingClientRect(), clips });
      }
    }
    const geometry = cache.get(sample.anchorId);
    if (!geometry || !geometry.rect.width || !geometry.rect.height) continue;
    const x = geometry.rect.left + sample.relative.x * geometry.rect.width;
    const y = geometry.rect.top + sample.relative.y * geometry.rect.height;
    if (geometry.clips.some(r => x < r.left || x > r.right || y < r.top || y > r.bottom)) continue;
    if (!fullPage && (x < 0 || y < 0 || x > win.innerWidth || y > win.innerHeight)) continue;
    points.push({ x: x + (fullPage ? win.scrollX : 0), y: y + (fullPage ? win.scrollY : 0), weight: sample.dwellMs });
  }
  return points;
}
