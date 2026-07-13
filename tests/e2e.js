/* Сквозные (e2e) тесты PWA «Оценим» в Chromium.
   Запуск: npm test (нужен пакет playwright или playwright-core;
   бинарь Chromium можно указать через переменную окружения CHROMIUM_PATH). */
'use strict';

const path = require('path');
const fs = require('fs');
const http = require('http');
const { spawn } = require('child_process');

let pw;
try { pw = require('playwright'); } catch (e) { pw = require('playwright-core'); }

const ROOT = path.resolve(__dirname, '..');
const SHOTS = process.env.E2E_SHOTS || path.join(ROOT, 'test-results');
const PORT = Number(process.env.E2E_PORT || 8080);
// ?e2eLocalOnly=1 отключает облако (даже если в firebase-config.js уже вписан
// боевой проект) — этот файл проверяет именно локальный офлайн-режим приложения;
// облачные кабинеты покрыты отдельно в tests/e2e-cabinets.js на эмуляторах Firebase.
const BASE = `http://localhost:${PORT}/?e2eLocalOnly=1`;

let passed = 0;
let failed = 0;
function check(name, cond) {
  if (cond) { passed++; console.log('  PASS  ' + name); }
  else { failed++; console.log('  FAIL  ' + name); }
}

function waitPort(port, tries = 50) {
  return new Promise((resolve, reject) => {
    const tick = (n) => {
      const req = http.get({ port, path: '/' }, (res) => { res.resume(); resolve(); });
      req.on('error', () => (n > 0 ? setTimeout(() => tick(n - 1), 200) : reject(new Error('server not up'))));
    };
    tick(tries);
  });
}

/* Тестовое «плохое» фото: равномерно тёмный PNG без деталей —
   должно получить пометки «тёмное» и «нечёткое». */
function makeDarkPng(file) {
  const zlib = require('zlib');
  const W = 120;
  const H = 120;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    for (let x = 0; x < W; x++) {
      const o = y * (1 + W * 3) + 1 + x * 3;
      raw[o] = 18; raw[o + 1] = 18; raw[o + 2] = 22;
    }
  }
  const crcTable = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[n] = c >>> 0;
  }
  const crc32 = (buf) => {
    let c = 0xffffffff;
    for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([len, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8 бит, truecolor
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  fs.writeFileSync(file, png);
}

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const darkPng = path.join(SHOTS, 'fixture-dark.png');
  makeDarkPng(darkPng);
  const sharpPng = path.join(ROOT, 'icons', 'icon-512.png');

  const server = spawn('python3', ['-m', 'http.server', String(PORT), '-d', ROOT], { stdio: 'ignore' });
  await waitPort(PORT);

  const browser = await pw.chromium.launch(
    process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}
  );
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: 'ru-RU',
    timezoneId: 'Europe/Moscow',
    geolocation: { latitude: 59.9871, longitude: 30.2571, accuracy: 10 },
    permissions: ['geolocation'],
    serviceWorkers: 'allow'
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { failed++; console.log('  FAIL  pageerror: ' + e.message); });
  await page.addInitScript(() => { window.print = () => { window.__printed = true; }; });

  console.log('— Загрузка и PWA —');
  await page.goto(BASE, { waitUntil: 'load' });
  check('заголовок страницы', (await page.title()).includes('Оценим'));
  await page.waitForSelector('.welcome-card, .empty');
  check('главный экран отрисован', (await page.locator('.welcome-card, .stats').first().isVisible()));

  const mf = await page.evaluate(async () => {
    const r = await fetch('manifest.webmanifest');
    return r.ok ? r.json() : null;
  });
  check('манифест валиден (standalone, «Оценим»)', !!mf && mf.short_name === 'Оценим' && mf.display === 'standalone');
  check('в манифесте 3 иконки и 2 ярлыка', !!mf && mf.icons.length === 3 && mf.shortcuts.length === 2);

  const assetsOk = await page.evaluate(async () => {
    const urls = ['icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png',
      'icons/apple-touch-icon.png', 'icons/favicon.svg', 'sw.js', 'css/styles.css'];
    const rs = await Promise.all(urls.map((u) => fetch(u)));
    return rs.every((r) => r.ok);
  });
  check('статические ресурсы отдаются (200)', assetsOk);

  const swOk = await page.evaluate(() =>
    Promise.race([
      navigator.serviceWorker.ready.then(() => true),
      new Promise((res) => setTimeout(() => res(false), 8000))
    ])
  );
  check('service worker активен', swOk);

  console.log('— Демо-данные и главная —');
  await page.click('[data-action="seed-demo"]');
  await page.waitForSelector('.stat');
  check('демо-данные: 3 плитки статистики', (await page.locator('.stat').count()) === 3);
  check('последние заказы на главной', (await page.locator('.order-card').count()) > 0);
  await page.screenshot({ path: SHOTS + '/01-home.png' });

  console.log('— Заказы: список, поиск, создание —');
  await page.click('[data-tab="orders"]');
  await page.waitForSelector('.fab');
  check('4 демо-заказа в списке', (await page.locator('#orders-list .order-card').count()) === 4);

  await page.fill('#orders-search', 'Toyota');
  // Ждём debounce (150мс) + небольшой запас
  await page.waitForFunction(() => document.querySelectorAll('#orders-list .order-card').length === 1, { timeout: 2000 });
  check('поиск фильтрует список (1 результат)', (await page.locator('#orders-list .order-card').count()) === 1);
  check('поле поиска не теряет фокус', await page.evaluate(() => document.activeElement.id === 'orders-search'));
  await page.fill('#orders-search', '');
  await page.waitForFunction(() => document.querySelectorAll('#orders-list .order-card').length === 4, { timeout: 2000 });

  await page.click('.fab');
  await page.waitForSelector('.type-card');
  await page.click('[data-type-select="garage"]');
  await page.fill('input[name="title"]', 'Гараж 24 м², ГСК «Волна»');
  await page.fill('input[name="address"]', 'СПб, ул. Планерная, 15');
  await page.fill('input[name="client"]', 'Сидоров П.П.');
  await page.click('form[data-form="order"] button[type="submit"]');
  await page.waitForSelector('.sheet', { state: 'detached' });
  check('заказ создан (стало 5)', (await page.locator('#orders-list .order-card').count()) === 5);
  await page.screenshot({ path: SHOTS + '/02-orders.png' });

  await page.locator('#orders-list .order-card').first().click();
  await page.waitForSelector('.sheet');
  check('карточка заказа: таймлайн статусов', await page.locator('.timeline').isVisible());
  await page.screenshot({ path: SHOTS + '/03-order-detail.png' });

  console.log('— Осмотр: чек-лист, гео, фото, качество —');
  await page.click('[data-action="start-inspection"]');
  await page.waitForSelector('.check-item');
  check('чек-лист гаража: 5 пунктов', (await page.locator('.check-item').count()) === 5);

  await page.locator('.tri').nth(0).locator('button').nth(0).click();
  await page.locator('.tri').nth(1).locator('button').nth(1).click();
  await page.waitForSelector('[data-insp-note]');
  await page.fill('[data-insp-note]', 'Трещина в плите перекрытия');
  await page.locator('.tri').nth(2).locator('button').nth(0).click();
  check('прогресс 3/5 (60%)', (await page.locator('.progressbar > div').getAttribute('style')).includes('60%'));

  await page.click('[data-action="insp-geo"]');
  await page.waitForSelector('text=Зафиксирована');
  check('геометка зафиксирована', (await page.locator('text=59.98710').count()) > 0);

  await page.setInputFiles('#photo-input', [sharpPng, darkPng]);
  await page.waitForFunction(() => document.querySelectorAll('.photo img').length === 2);
  check('2 фото добавлены и сжаты', true);
  check('проверка качества пометила тёмное фото', (await page.locator('.photo__flag').count()) >= 1);
  await page.screenshot({ path: SHOTS + '/04-inspection.png' });

  console.log('— Перезагрузка: фото должны подняться из IndexedDB —');
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('.tabbar');
  await page.click('[data-tab="inspect"]');
  await page.locator('.order-card').first().click();
  await page.waitForSelector('.check-item');
  check('фото пережили перезагрузку (IndexedDB)', (await page.locator('.photo img').count()) === 2);
  check('пометки качества сохранились', (await page.locator('.photo__flag').count()) >= 1);

  await page.fill('#insp-conclusion', 'Гараж в удовлетворительном состоянии.');
  await page.click('[data-action="insp-finish"]');
  await page.waitForSelector('[data-yes]');
  await page.click('[data-yes]');
  await page.waitForSelector('text=Завершённые');
  check('осмотр завершён', true);

  console.log('— Отчёт: создание, подпись, отправка, печать —');
  await page.click('[data-tab="reports"]');
  check('демо-отчёт в списке', (await page.locator('.order-card').count()) === 1);
  await page.click('[data-action="pick-report-order"]');
  await page.waitForSelector('.sheet');
  await page.locator('.sheet button[data-action="new-report"]', { hasText: 'Гараж' }).click();
  await page.fill('input[name="marketValue"]', '850000');
  await page.click('form[data-form="report"] button[type="submit"]');
  await page.waitForSelector('[data-action="sign-report"]');
  check('ликвидационная = 85% от рыночной', (await page.getByText(/722[\s  ]500/).count()) > 0);

  await page.click('[data-action="sign-report"]');
  await page.waitForSelector('[data-action="send-report"]');
  check('отчёт подписан (демо-УКЭП)', (await page.locator('text=подписан').count()) > 0);
  await page.click('[data-action="send-report"]');
  await page.waitForSelector('text=Отправлен');
  check('отчёт отправлен в банк (демо)', true);
  await page.screenshot({ path: SHOTS + '/05-report.png' });

  await page.click('[data-action="print-report"]');
  const printed = await page.evaluate(() => window.__printed === true);
  const printDoc = await page.evaluate(() => document.querySelector('#print-root .print-doc') !== null);
  const printPhotos = await page.evaluate(() => document.querySelectorAll('#print-root .print-photos img').length);
  check('печатная форма собрана', printed && printDoc);
  check('фото попали в печатную форму', printPhotos === 2);

  console.log('— Калькулятор —');
  await page.click('[data-action="close-sheet"]');
  await page.click('.app-header [data-action="calc-open"]');
  await page.waitForSelector('#calc-form');
  await page.fill('input[name="area"]', '54');
  await page.click('#calc-form button[type="submit"]');
  await page.waitForSelector('.calc-result__value');
  const calcVal = (await page.locator('.calc-result__value').textContent()).trim();
  check('калькулятор посчитал (' + calcVal + ')', /₽/.test(calcVal));
  await page.screenshot({ path: SHOTS + '/06-calc.png' });
  await page.keyboard.press('Escape');
  await page.waitForSelector('.sheet', { state: 'detached' });
  check('Escape закрывает шторку', true);

  console.log('— Темы оформления —');
  await page.click('[data-tab="more"]');
  await page.click('[data-action="theme-set"][data-theme="dark"]');
  check('тёмная тема применилась', await page.evaluate(() => document.documentElement.dataset.theme === 'dark'));
  await page.screenshot({ path: SHOTS + '/07-dark.png' });
  await page.click('[data-action="theme-set"][data-theme="auto"]');

  console.log('— Офлайн-режим (сервер остановлен) —');
  server.kill('SIGKILL');
  await new Promise((r) => setTimeout(r, 700));
  await page.reload({ waitUntil: 'load' }).catch(() => {});
  await page.waitForSelector('.welcome-card, .stats', { timeout: 8000 }).catch(() => {});
  check('приложение работает без сети (кэш SW)', await page.locator('.welcome-card, .stats').first().isVisible().catch(() => false));
  const kept = await page.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('ocenim.db.v1'));
    return { orders: d.orders.length, reports: d.reports.length };
  });
  check('данные на месте офлайн (5 заказов, 2 отчёта)', kept.orders === 5 && kept.reports === 2);
  await page.click('[data-tab="inspect"]');
  await page.locator('.order-card', { hasText: 'Гараж' }).first().click();
  await page.waitForSelector('.check-item');
  check('фото доступны офлайн (IndexedDB)', (await page.locator('.photo img').count()) === 2);
  await page.screenshot({ path: SHOTS + '/08-offline.png' });

  await browser.close();
  console.log(`\nИтог: PASS ${passed} / FAIL ${failed}`);
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error('CRASH:', e);
  process.exit(2);
});
