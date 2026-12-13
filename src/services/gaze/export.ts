import type { GazeSession } from './types';
import { projectSamples } from './coordinates';
import { drawHeatmap, HEAT_COLORS } from './heatmap';

export async function exportPng(session: GazeSession) {
  const { default: html2canvas } = await import('html2canvas');
  const previousFrames = new Set(document.querySelectorAll('iframe.html2canvas-container'));
  let image: HTMLCanvasElement;
  try {
    image = await html2canvas(document.body, {
      backgroundColor: '#090709', scale: 1, logging: false, useCORS: true,
      ignoreElements: element => element.hasAttribute('data-gaze-ignore') || element.id.startsWith('webgazer'),
      onclone: async doc => {
        // Expand internal chat scrolling ONLY in the detached export clone.
        // The participant's DOM, messages, focus and scroll positions are untouched.
        const app = doc.querySelector<HTMLElement>('[data-gaze-app]');
        if (app) {
          app.style.height = 'auto';
          app.style.overflow = 'visible';
          app.style.minHeight = `${innerHeight}px`;
        }
        doc.querySelectorAll<HTMLElement>('.chat-scroll-area, .research-conversation, [data-gaze-expand]').forEach(el => {
          el.style.height = 'auto'; el.style.maxHeight = 'none';
          el.style.overflow = 'visible';
          if (el.classList.contains('conversation-body')) el.style.flex = 'none';
          el.scrollTop = 0; el.scrollLeft = 0;
        });
        if (app?.firstElementChild) {
          // MainView uses lg:h-full; let its columns grow with the full transcript.
          doc.querySelectorAll<HTMLElement>('[data-gaze-view="main"] > div').forEach(el => {
            el.style.height = 'auto'; el.style.overflow = 'visible';
          });
        }
        // SVG images serialized by html2canvas cannot see the page stylesheet.
        // Embed computed paint styles so React Flow edges and markers survive.
        doc.querySelectorAll<SVGElement>('svg, svg *').forEach(element => {
          const computed = doc.defaultView!.getComputedStyle(element);
          for (const property of ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'color', 'font-family', 'font-size', 'font-weight']) {
            element.style.setProperty(property, computed.getPropertyValue(property));
          }
        });
        // Render field text with a centered baseline; html2canvas's native input
        // painter clips some fonts. The replacement exists only in the clone.
        doc.querySelectorAll<HTMLInputElement>('input:not([type="checkbox"]):not([type="radio"]):not([type="hidden"])').forEach(input => {
          const text = doc.createElement('img');
          for (const attribute of [...input.attributes]) text.setAttribute(attribute.name, attribute.value);
          const computed = doc.defaultView!.getComputedStyle(input);
          for (const property of [...computed]) text.style.setProperty(property, computed.getPropertyValue(property));
          const raster = doc.createElement('canvas');
          const width = parseFloat(computed.width), height = parseFloat(computed.height);
          raster.width = Math.max(1, Math.ceil(width * 2)); raster.height = Math.max(1, Math.ceil(height * 2));
          const context = raster.getContext('2d')!;
          context.scale(2, 2);
          context.font = `${computed.fontStyle} ${computed.fontWeight} ${computed.fontSize} ${computed.fontFamily}`;
          context.fillStyle = input.value ? computed.color : doc.defaultView!.getComputedStyle(input, '::placeholder').color;
          context.textBaseline = 'middle';
          context.fillText(input.value || input.placeholder, parseFloat(computed.paddingLeft) - input.scrollLeft, height / 2);
          text.src = raster.toDataURL();
          input.replaceWith(text);
        });
        // html2canvas inserts its iframe in the original page, not this clone.
        const width = Math.max(doc.documentElement.scrollWidth, doc.body.scrollWidth, innerWidth);
        const height = Math.max(doc.documentElement.scrollHeight, doc.body.scrollHeight, innerHeight);
        if (width > 16384 || height > 30000 || width * height > 32_000_000) {
          throw new Error('La conversación es demasiado grande para una sola imagen. Descarga CSV o JSON, o exporta antes una sesión más corta.');
        }
        const heatmap = doc.createElement('canvas');
        drawHeatmap(heatmap, width, height, projectSamples(session.samples, doc, true));
        Object.assign(heatmap.style, { position: 'absolute', left: '0', top: '0', pointerEvents: 'none', zIndex: '9999' });
        doc.body.appendChild(heatmap);
        // React Flow draws paths outside its SVG's nominal 300×150 viewport.
        // Give each edge an image with an explicit local viewBox, including its
        // marker definitions; otherwise SVG rasterization truncates those paths.
        doc.querySelectorAll<SVGSVGElement>('.react-flow__viewport svg').forEach(svg => {
          if (!svg.querySelector('.react-flow__edge')) return;
          const bounds = svg.getBBox();
          const padding = 20;
          const x = bounds.x - padding, y = bounds.y - padding;
          const edgeWidth = Math.max(1, bounds.width + padding * 2);
          const edgeHeight = Math.max(1, bounds.height + padding * 2);
          const copy = svg.cloneNode(true) as SVGSVGElement;
          const definitions = svg.closest('.react-flow__viewport')?.querySelector('svg.react-flow__marker defs');
          if (definitions) copy.prepend(definitions.cloneNode(true));
          copy.setAttribute('viewBox', `${x} ${y} ${edgeWidth} ${edgeHeight}`);
          copy.setAttribute('width', String(edgeWidth)); copy.setAttribute('height', String(edgeHeight));
          copy.removeAttribute('style');
          const image = doc.createElement('img');
          image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
          Object.assign(image.style, { position: 'absolute', left: `${x}px`, top: `${y}px`, width: `${edgeWidth}px`, height: `${edgeHeight}px`, maxWidth: 'none', zIndex: svg.style.zIndex || '0' });
          svg.replaceWith(image);
        });
      },
    });
  } finally {
    // The library does not detach its clone if onclone/rendering throws.
    document.querySelectorAll('iframe.html2canvas-container').forEach(frame => {
      if (!previousFrames.has(frame)) frame.remove();
    });
  }
  // Legend and session identification go outside the captured interface.
  const output = document.createElement('canvas');
  output.width = image.width; output.height = image.height + 112;
  const ctx = output.getContext('2d')!;
  ctx.drawImage(image, 0, 0);
  ctx.fillStyle = '#140d20'; ctx.fillRect(0, image.height, output.width, 112);
  ctx.fillStyle = '#e9d5ff'; ctx.font = '12px sans-serif';
  ctx.fillText(`Sesión ${session.id}`, 16, image.height + 22);
  ctx.fillStyle = '#c4b5d0'; ctx.font = '11px sans-serif';
  ctx.fillText(`${session.samples.length} muestras · ${session.startedAt}`, 16, image.height + 42);
  const barWidth = Math.min(360, output.width - 32);
  const gradient = ctx.createLinearGradient(16, 0, 16 + barWidth, 0);
  HEAT_COLORS.forEach((color, index) => gradient.addColorStop(index / 4, color));
  ctx.fillStyle = gradient; ctx.fillRect(16, image.height + 55, barWidth, 10);
  ctx.fillStyle = '#e9d5ff';
  ctx.fillText('Muy baja', 16, image.height + 81);
  ctx.fillText('Muy alta', 16 + barWidth - 42, image.height + 81);
  ctx.fillStyle = '#c4b5d0';
  ctx.fillText('Intensidad relativa · contenido actual y conversación expandida', 16, image.height + 100, output.width - 32);
  return new Promise<Blob>((resolve, reject) => output.toBlob(blob => {
    if (blob) resolve(blob); else reject(new Error('No se pudo generar el archivo PNG.'));
  }, 'image/png'));
}
