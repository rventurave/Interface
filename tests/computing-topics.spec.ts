import { expect, test } from '@playwright/test';
import { COMPUTING_TOPICS, findComputingTopics } from '../src/data/computingTopics';

const ids = (text: string) => findComputingTopics(text).map((topic) => topic.id);

test('reconoce acentos, alias y lenguajes sin confundir palabras parciales', () => {
  expect(ids('Me interesa ROBÓTICA y visión artificial')).toEqual(expect.arrayContaining(['robotica', 'vision', 'ia', 'computacion']));
  expect(ids('JavaScript, C++ y C#')).toEqual(expect.arrayContaining(['javascript', 'cpp', 'csharp']));
  expect(ids('JavaScript')).not.toContain('java');
  expect(ids('viajar a una playa')).toEqual([]);
});

test('el catálogo tiene relaciones válidas y expande sin duplicados', () => {
  const topicIds = new Set(COMPUTING_TOPICS.map((topic) => topic.id));
  expect(topicIds.size).toBe(COMPUTING_TOPICS.length);
  for (const topic of COMPUTING_TOPICS) {
    for (const id of [...topic.parents, ...(topic.suggestions ?? [])]) expect(topicIds.has(id)).toBe(true);
  }
  const result = ids('Python, python y programación');
  expect(result).toEqual(expect.arrayContaining(['python', 'programacion', 'computacion', 'algoritmos', 'estructuras']));
  expect(new Set(result).size).toBe(result.length);
});

test('crea y conecta temas del catálogo desde un grafo vacío', async ({ page }) => {
  await page.goto('./');
  const nodes = page.locator('.react-flow__node-profile');
  await expect(page.getByRole('heading', { name: 'Tu perfil de investigación' })).toBeVisible();
  await expect(nodes).toHaveCount(0);
  const input = page.getByRole('textbox', { name: 'Intereses o respuesta a la pregunta elegida' });
  await input.fill('Quiero aprender Python');
  await input.press('Enter');
  await expect(nodes).toHaveCount(3);
  await expect(page.getByLabel('Nuevo en la última consulta')).toHaveCount(3);
  await expect(page.locator('.react-flow__edge')).toHaveCount(2);
  await expect(page.locator('[data-id="topic-python"]')).toContainText('Python');
  await expect(page.locator('[data-id="topic-programacion"]')).toContainText('Programación');
  await expect(page.locator('[data-id="topic-computacion"]')).toContainText('Ciencias de la Computación');
  await input.fill('PYTHON');
  await input.press('Enter');
  await expect(nodes).toHaveCount(3);
  await expect(page.getByLabel('Nuevo en la última consulta')).toHaveCount(0);
  await input.fill('Me interesa SQL');
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(nodes).toHaveCount(5);
  await expect(page.getByLabel('Nuevo en la última consulta')).toHaveCount(2);
  await expect(page.locator('[data-id="topic-sql"]').getByText('NEW', { exact: true })).toBeVisible();
  await expect(page.locator('[data-id="topic-bd"]').getByText('NEW', { exact: true })).toBeVisible();
  await expect(page.locator('[data-id="topic-python"]').getByText('NEW', { exact: true })).toHaveCount(0);
  await expect(page.locator('.react-flow__edge')).toHaveCount(4);
  await input.fill('Quiero viajar a la playa');
  await input.press('Enter');
  await expect(page.getByText('No encontré temas de computación', { exact: false })).toBeVisible();
  await expect(page.getByLabel('Nuevo en la última consulta')).toHaveCount(0);
  await expect(nodes).toHaveCount(5);
});

test('cada nodo conserva su chat y borrador sin mezclarlo con el principal', async ({ page }) => {
  await page.goto('./');
  const mainInput = page.getByRole('textbox', { name: 'Intereses o respuesta a la pregunta elegida' });
  await mainInput.fill('Python');
  await mainInput.press('Enter');
  const python = page.locator('[data-id="topic-python"]');
  const programming = page.locator('[data-id="topic-programacion"]');
  await expect(python).toBeVisible();
  await mainInput.fill('Borrador del chat principal');
  await python.click();
  await expect(page.getByRole('heading', { name: 'Chat de Python', exact: true })).toBeVisible();
  const input = page.getByRole('textbox', { name: 'Pregunta sobre el tema seleccionado' });
  await input.fill('¿Cómo empiezo con Python?');
  await input.press('Enter');
  const chat = page.getByRole('region', { name: 'Chat del nodo' });
  await expect(chat.getByText('¿Cómo empiezo con Python?', { exact: true })).toBeVisible();
  await input.fill('Borrador de Python');
  await programming.click();
  await expect(page.getByRole('heading', { name: 'Chat de Programación', exact: true })).toBeVisible();
  await expect(input).toHaveValue('');
  await expect(chat.getByText('¿Cómo empiezo con Python?', { exact: true })).toHaveCount(0);
  await input.fill('¿Qué es un algoritmo?');
  await input.press('Enter');
  await python.click();
  await expect(input).toHaveValue('Borrador de Python');
  await expect(chat.getByText('¿Cómo empiezo con Python?', { exact: true })).toBeVisible();
  await expect(chat.getByText('¿Qué es un algoritmo?', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Volver al chat principal', exact: false }).click();
  await expect(mainInput).toHaveValue('Borrador del chat principal');
  await expect(page.locator('.question-choice')).toHaveCount(2);
  await programming.click();
  await expect(chat.getByText('¿Qué es un algoritmo?', { exact: true })).toBeVisible();
  await expect(page.locator('.react-flow__node-profile')).toHaveCount(3);
});

test('solo una consulta enviada marca el nodo actual y los nodos recreados empiezan sin consultas', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('investigraph-researched-nodes', JSON.stringify(['topic-python', 'topic-programacion']));
    localStorage.setItem('investigraph-consulted-nodes-v2', JSON.stringify(['topic-python', 'topic-programacion']));
  });
  await page.goto('./');
  const mainInput = page.getByRole('textbox', { name: 'Intereses o respuesta a la pregunta elegida' });
  await mainInput.fill('Python');
  await mainInput.press('Enter');
  const python = page.locator('[data-id="topic-python"]');
  const programming = page.locator('[data-id="topic-programacion"]');
  const back = page.getByRole('button', { name: 'Volver al chat principal', exact: false });
  await expect(page.locator('[data-id="topic-computacion"] .map-circle')).toHaveCSS('border-color', 'rgb(59, 130, 246)');
  for (const node of [python, programming]) {
    await expect(node.locator('.map-circle')).toHaveCSS('border-color', 'rgb(139, 92, 246)');
  }
  await python.click();
  await expect(python.locator('.map-circle')).toHaveCSS('border-color', 'rgb(34, 197, 94)');
  const input = page.getByRole('textbox', { name: 'Pregunta sobre el tema seleccionado' });
  await input.fill('   ');
  await input.press('Enter');
  await back.click();
  await expect(python.locator('.map-circle')).toHaveCSS('border-color', 'rgb(139, 92, 246)');
  await python.click();
  await input.fill('¿Cómo puedo aprender Python?');
  await input.press('Enter');
  await expect(python.locator('.map-circle')).toHaveCSS('border-color', 'rgb(34, 197, 94)');
  await back.click();
  await expect(python.locator('.map-circle')).toHaveCSS('border-color', 'rgb(250, 204, 21)');
  await expect(programming.locator('.map-circle')).toHaveCSS('border-color', 'rgb(139, 92, 246)');
  await page.reload();
  await mainInput.fill('Python');
  await mainInput.press('Enter');
  await expect(python.locator('.map-circle')).toHaveCSS('border-color', 'rgb(139, 92, 246)');
  await expect(programming.locator('.map-circle')).toHaveCSS('border-color', 'rgb(139, 92, 246)');
});
