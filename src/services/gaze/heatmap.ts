import type { ProjectedPoint } from './coordinates';

export const HEAT_COLORS = ['#2563eb', '#22c55e', '#facc15', '#f97316', '#ef4444'];
const stops = [[37, 99, 235], [34, 197, 94], [250, 204, 21], [249, 115, 22], [239, 68, 68]];

// Sum dwell time into a low-resolution Gaussian field; avoid drawing one
// gradient per recorded sample and keep full-screen redraws inexpensive.
export function drawHeatmap(canvas: HTMLCanvasElement, width: number, height: number, points: ProjectedPoint[]) {
  const step = 5;
  const cols = Math.max(1, Math.ceil(width / step));
  const rows = Math.max(1, Math.ceil(height / step));
  canvas.width = Math.ceil(width);
  canvas.height = Math.ceil(height);
  const ctx = canvas.getContext('2d');
  if (!ctx || !points.length) return;
  const grid = new Map<number, number>();
  for (const point of points) {
    const cx = Math.floor(point.x / step), cy = Math.floor(point.y / step);
    if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) continue;
    const key = cy * cols + cx;
    grid.set(key, (grid.get(key) ?? 0) + point.weight);
  }
  const field = new Float32Array(cols * rows);
  const radius = 12;
  for (const [key, weight] of grid) {
    const cx = key % cols, cy = Math.floor(key / cols);
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const x = cx + dx, y = cy + dy;
        const distance = dx * dx + dy * dy;
        if (x < 0 || y < 0 || x >= cols || y >= rows || distance > radius * radius) continue;
        field[y * cols + x] += weight * Math.exp(-distance / 32);
      }
    }
  }
  let max = 0;
  for (const value of field) max = Math.max(max, value);
  if (!max) return;
  const buffer = canvas.ownerDocument.createElement('canvas');
  buffer.width = cols; buffer.height = rows;
  const bctx = buffer.getContext('2d')!;
  const pixels = bctx.createImageData(cols, rows);
  for (let i = 0; i < field.length; i++) {
    const intensity = field[i] / max;
    if (intensity < 0.015) continue;
    const position = Math.min(3.999, intensity * 4);
    const index = Math.floor(position), mix = position - index;
    for (let c = 0; c < 3; c++) pixels.data[i * 4 + c] = stops[index][c] * (1 - mix) + stops[index + 1][c] * mix;
    pixels.data[i * 4 + 3] = Math.round(200 * Math.min(1, intensity * 4));
  }
  bctx.putImageData(pixels, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(buffer, 0, 0, width, height);
}
