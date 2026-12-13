import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

// This isolated test double exercises UI/session/export behavior only. Production
// always loads real WebGazer; no test predictions or fallback data ship in src.
async function installTestEngine(page: Page) {
  await page.route('**/vendor/gaze/webgazer.js', route => route.fulfill({
    contentType: 'application/javascript', body: `
      (() => {
        let listener = () => {}, interval, stream, target = {x: 500, y: 300}, training = [];
        const mouseTrain = () => training.push('mouse');
        const tracker = { getEyePatches: async () => ({left: {}, right: {}}) };
        const wg = window.webgazer = {
          params: {}, getTracker: () => tracker,
          saveDataAcrossSessions() {}, clearData: async () => { training = []; },
          setGazeListener(fn) { listener = fn; }, clearGazeListener() { listener = () => {}; },
          removeMouseEventListeners() { document.removeEventListener('click', mouseTrain, true); document.removeEventListener('mousemove', mouseTrain, true); }, recordScreenPosition(x, y) { training.push([x, y]); },
          async begin() {
            stream = await navigator.mediaDevices.getUserMedia({video: true});
            const video = document.createElement('video'); video.id = 'webgazerVideoFeed';
            video.srcObject = stream; video.autoplay = true; document.body.append(video);
            document.addEventListener('click', mouseTrain, true); document.addEventListener('mousemove', mouseTrain, true);
            await this.resume();
          },
          async resume() {
            clearInterval(interval);
            interval = setInterval(async () => {
              await tracker.getEyePatches();
              const point = document.querySelector('[aria-label="Punto de validación"]');
              const r = point?.getBoundingClientRect();
              listener({ ...(r ? {x:r.left+r.width/2,y:r.top+r.height/2} : target), eyeFeatures: {} });
            }, 65);
          },
          pause() { clearInterval(interval); }, end() { clearInterval(interval); document.getElementById('webgazerVideoFeed')?.remove(); },
        };
        window.__eyeTest = {
          target(x,y) { target = {x,y}; },
          training: () => training.length,
          tracks: () => stream?.getTracks().map(t=>t.readyState),
        };
      })();
    `,
  }));
}
async function openPanel(page: Page) {
  const panel = page.getByRole('region', { name: 'Administración del seguimiento ocular' });
  if (!await panel.isVisible()) await page.getByRole('button', { name: 'Panel de evaluación ocular', exact: true }).click();
}
async function startAndCalibrate(page: Page) {
  await openPanel(page);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Iniciar seguimiento', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Calibración ocular' })).toBeVisible();
  // Intervals intentionally allow separate eye feature observations per click.
  for (let p = 1; p <= 9; p++) {
    for (let c = 0; c < 5; c++) {
      await page.waitForTimeout(245);
      await page.getByRole('button', { name: `Punto ${p}, ${c} de 5`, exact: true }).click();
    }
  }
  await page.getByRole('button', { name: 'Comenzar sesión', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}
async function download(page: Page, label: string) {
  const [file] = await Promise.all([
    page.waitForEvent('download'), page.getByRole('button', { name: label, exact: true }).click(),
  ]);
  const path = await file.path();
  return { name: file.suggestedFilename(), bytes: await readFile(path!) };
}
async function aimAt(page: Page, selector: string) {
  await page.locator(selector).first().evaluate(el => {
    const r = el.getBoundingClientRect();
    (window as any).__eyeTest.target(r.left + r.width / 2, r.top + r.height / 2);
  });
  await page.waitForTimeout(700);
}

test('two independent sessions preserve chat, calibration and export without displaying heat', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await installTestEngine(page);
  await page.goto('');
  const initial = await page.locator('.research-conversation').boundingBox();
  await startAndCalibrate(page);
  await expect(page.locator('.gaze-heatmap')).toHaveCount(0);
  await expect(page.locator('#webgazerVideoFeed')).toBeHidden();
  await expect(page.locator('[id="gaze-panel"]')).toHaveCount(0);
  expect(await page.locator('.research-conversation').boundingBox()).toEqual(initial);
  const input = page.getByRole('textbox', { name: 'Intereses o respuesta a la pregunta elegida' });
  await input.fill('Primera conversación sobre datos');
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await aimAt(page, '.conversation-message');
  for (let i = 0; i < 8; i++) {
    await input.fill(`Mensaje adicional ${i}: conservar el historial completo al exportar`);
    await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  }
  await page.locator('.conversation-body').evaluate(el => { el.scrollTop = 60; });
  const scrollBeforeExport = await page.locator('.conversation-body').evaluate(el => el.scrollTop);
  expect(await page.evaluate(() => (window as any).__eyeTest.training())).toBe(45);
  await openPanel(page);
  const first = await download(page, 'JSON');
  const session1 = JSON.parse(first.bytes.toString());
  expect(session1.samples.length).toBeGreaterThan(0);
  expect(session1.calibration.points).toBe(9);
  expect(session1.samples.every((s: any) => s.sessionId === session1.id)).toBe(true);
  expect(session1.samples.some((s: any) => s.dwellMs > 0)).toBe(true);
  await input.fill('Borrador que debe conservarse');
  const png = await download(page, 'Descargar mapa PNG');
  expect(await page.locator('.conversation-body').evaluate(el => el.scrollTop)).toBe(scrollBeforeExport);
  await expect(input).toHaveValue('Borrador que debe conservarse');
  expect(png.bytes.readUInt32BE(20)).toBeGreaterThan(1112);
  await (await import('node:fs/promises')).writeFile(testInfo.outputPath('primer-mapa.png'), png.bytes);
  await testInfo.attach('primer-mapa.png', { body: png.bytes, contentType: 'image/png' });
  await page.screenshot({ path: testInfo.outputPath('interfaz-panel.png') });
  expect(png.bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  expect(png.name).toContain(session1.id);
  await expect(page.locator('.gaze-heatmap')).toHaveCount(0);
  await page.getByRole('button', { name: 'Reiniciar seguimiento', exact: true }).click();
  await expect(page.locator('.conversation-message').first()).toContainText('Primera conversación');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).__eyeTest.training())).toBe(45);
  await input.fill('Segunda conversación independiente');
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await page.locator('.conversation-message').last().scrollIntoViewIfNeeded();
  await aimAt(page, '.conversation-message:last-child');
  await openPanel(page);
  const second = await download(page, 'JSON');
  const session2 = JSON.parse(second.bytes.toString());
  expect(session2.id).not.toBe(session1.id);
  expect(session2.samples.every((s: any) => s.sessionId === session2.id)).toBe(true);
  expect(session2.calibration).toEqual(session1.calibration);
  expect(await page.locator('.conversation-message').count()).toBe(20);
  const csv = await download(page, 'CSV');
  expect(csv.bytes.toString()).toContain('session_id,timestamp,elapsed_ms,x,y');
  expect(csv.bytes.toString()).toContain(session2.id);
  const secondPng = await download(page, 'Descargar mapa PNG');
  expect(secondPng.name).not.toBe(png.name);
  expect(secondPng.name).toContain(session2.id);
  await page.getByRole('button', { name: 'Visualizar mapa de calor', exact: true }).click();
  await expect(page.locator('.gaze-heatmap')).toHaveCSS('pointer-events', 'none');
  await input.fill('Escribir con la capa visible');
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await page.getByRole('button', { name: 'Ocultar mapa de calor', exact: true }).click();
  await page.getByRole('button', { name: 'Finalizar seguimiento', exact: true }).click();
  expect(await page.evaluate(() => (window as any).__eyeTest.tracks())).toEqual(['ended']);
  expect(errors).toEqual([]);
});

test('undownloaded reset confirmation, no mouse training, hide controls and resize invalidation', async ({ page }) => {
  await installTestEngine(page); await page.goto(''); await startAndCalibrate(page);
  await aimAt(page, '.conversation-intro');
  await page.mouse.move(100, 100); await page.mouse.click(1100, 100);
  expect(await page.evaluate(() => (window as any).__eyeTest.training())).toBe(45);
  await openPanel(page);
  await page.getByRole('button', { name: 'Reiniciar seguimiento', exact: true }).click();
  await expect(page.getByRole('group', { name: 'Confirmar eliminación de datos' })).toBeVisible();
  await page.getByRole('button', { name: 'Conservar datos' }).click();
  await expect(page.getByRole('group', { name: 'Confirmar eliminación de datos' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Reiniciar seguimiento', exact: true }).click();
  await page.getByRole('button', { name: 'Eliminar e iniciar', exact: true }).click();
  await page.keyboard.press('Alt+Shift+KeyE');
  await expect(page.getByRole('button', { name: 'Panel de evaluación ocular', exact: true })).toHaveCount(0);
  await page.keyboard.press('Alt+Shift+KeyE');
  await expect(page.getByRole('button', { name: 'Panel de evaluación ocular', exact: true })).toBeVisible();
  await page.setViewportSize({ width: 1200, height: 900 });
  await openPanel(page);
  await expect(page.getByText('Cambió el tamaño de la ventana.', { exact: false })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reanudar', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Finalizar seguimiento', exact: true }).click();
});

test('permission rejection is recoverable and does not interrupt chat', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('denied', 'NotAllowedError'); };
  });
  await page.goto(''); await openPanel(page);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Iniciar seguimiento', exact: true }).click();
  await expect(page.getByText('Permiso de cámara denegado.', { exact: false })).toBeVisible();
  await page.getByRole('textbox').fill('El chat sigue funcionando');
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(page.locator('.conversation-message').first()).toHaveText('El chat sigue funcionando');
});

test('real local WebGazer initializes without uploading frames and refuses calibration without eyes', async ({ page }) => {
  test.setTimeout(90000);
  const requests: string[] = [];
  page.on('request', r => requests.push(r.url()));
  await page.goto(''); await openPanel(page); await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Iniciar seguimiento', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Calibración ocular' })).toBeVisible({ timeout: 60000 });
  await expect(page.locator('[id^="webgazer"]')).not.toHaveCount(0);
  for (const element of await page.locator('[id^="webgazer"]').all()) await expect(element).toBeHidden();
  await page.getByRole('button', { name: 'Punto 1, 0 de 5', exact: true }).click();
  await expect(page.getByText('No se detectan los ojos.', { exact: false })).toBeVisible();
  expect(requests.some(url => url.includes('/vendor/gaze/mediapipe/face_mesh/'))).toBe(true);
  const nonLocalEngineRequests = requests.filter(url => !url.startsWith('http://localhost:5173/') && !url.includes('fonts.googleapis.com') && !url.includes('fonts.gstatic.com') && !url.startsWith('data:') && !url.startsWith('blob:'));
  expect(nonLocalEngineRequests).toEqual([]);
  await page.getByRole('button', { name: 'Cancelar calibración' }).click();
  await openPanel(page);
  await page.getByRole('button', { name: 'Finalizar seguimiento', exact: true }).click();
  await expect(page.locator('[id^="webgazer"]')).toHaveCount(0);
});

test('element anchors follow nested scroll, resize, graph transforms and removal', async ({ page }) => {
  await page.goto('');
  const result = await page.evaluate(async () => {
    const { locateSample, projectSamples } = await import('/Interface/src/services/gaze/coordinates.ts');
    const fixture = document.createElement('div');
    fixture.setAttribute('data-gaze-app', '');
    fixture.style.cssText = 'position:fixed;top:100px;left:100px;width:400px;height:300px;overflow:auto;z-index:100';
    fixture.innerHTML = '<div style="height:100px"></div><div class="conversation-message" style="width:200px;height:80px;background:black">Ancla</div><div style="height:800px"></div>';
    document.body.appendChild(fixture);
    const message = fixture.querySelector('.conversation-message') as HTMLElement;
    const r = message.getBoundingClientRect();
    const location = locateSample(r.left + 50, r.top + 30)!;
    const sample = { ...location, dwellMs: 100 };
    const before = projectSamples([sample], document)[0];
    fixture.scrollTop = 50;
    const after = projectSamples([sample], document)[0];
    message.style.width = '400px';
    const resized = projectSamples([sample], document)[0];
    message.style.transform = 'translate(30px, 20px) scale(.8)';
    const transformed = projectSamples([sample], document)[0];
    const transformedRect = message.getBoundingClientRect();
    fixture.scrollTop = 700;
    const clipped = projectSamples([sample], document);
    message.remove();
    const removed = projectSamples([sample], document);
    fixture.remove();
    return { before, after, resized, transformed, transformedRect: { x: transformedRect.x, y: transformedRect.y, width: transformedRect.width, height: transformedRect.height }, clipped, removed };
  });
  expect(result.before.x).toBe(150);
  expect(result.after.y).toBe(result.before.y - 50);
  expect(result.resized.x).toBe(200);
  expect(result.transformed.x).toBeCloseTo(result.transformedRect.x + result.transformedRect.width * .25);
  expect(result.transformed.y).toBeCloseTo(result.transformedRect.y + result.transformedRect.height * .375);
  expect(result.clipped).toEqual([]);
  expect(result.removed).toEqual([]);
});

test('heatmap intensity depends on dwell time and has no opaque zero-data background', async ({ page }) => {
  await page.goto('');
  const pixels = await page.evaluate(async () => {
    const { drawHeatmap } = await import('/Interface/src/services/gaze/heatmap.ts');
    const canvas = document.createElement('canvas');
    drawHeatmap(canvas, 500, 200, [{ x: 100, y: 100, weight: 20 }, { x: 350, y: 100, weight: 200 }]);
    const ctx = canvas.getContext('2d')!;
    return {
      low: [...ctx.getImageData(102, 102, 1, 1).data],
      high: [...ctx.getImageData(352, 102, 1, 1).data],
      none: [...ctx.getImageData(0, 0, 1, 1).data],
    };
  });
  expect(pixels.high[0]).toBeGreaterThan(200);
  expect(pixels.high[0]).toBeGreaterThan(pixels.high[2]);
  expect(pixels.low[2]).toBeGreaterThan(pixels.low[0]);
  expect(pixels.none[3]).toBe(0);
});
