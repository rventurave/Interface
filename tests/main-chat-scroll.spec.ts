import { expect, test } from '@playwright/test';

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  test(`el chat principal muestra automáticamente el último mensaje (${viewport.width}px)`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('./');
    const input = page.getByRole('textbox', { name: 'Intereses o respuesta a la pregunta elegida' });
    const conversation = page.locator('.conversation-body');
    for (let i = 0; i < 8; i++) {
      await input.fill(`Quiero aprender Python: consulta ${i}. ${'Me interesa practicar programación. '.repeat(4)}`);
      await input.press('Enter');
      await expect(conversation.locator('[data-speaker="ai"]')).toHaveCount(i + 1);
    }
    await conversation.evaluate((element) => { element.scrollTop = 0; });
    await input.fill('¿Qué temas se relacionan con bases de datos?');
    await input.press('Enter');
    const latest = conversation.locator('[data-speaker="ai"]').last();
    await expect(latest).toContainText('Bases de Datos');
    await expect(latest).toBeInViewport();
    if (viewport.width >= 1024) {
      await expect.poll(() => conversation.evaluate((element) =>
        element.scrollHeight - element.clientHeight - element.scrollTop,
      )).toBeLessThan(35);
      await conversation.evaluate((element) => { element.scrollTop = 0; });
      await input.fill('Borrador sin enviar');
      await expect.poll(() => conversation.evaluate((element) => element.scrollTop)).toBe(0);
    }
  });
}
