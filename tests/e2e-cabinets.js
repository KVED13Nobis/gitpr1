/* Сквозной тест облачных кабинетов «Оценим» (оценщик / банк / залогодатель)
   на локальном Firebase Emulator Suite — без реального проекта/аккаунта.

   Запуск:
     1) npm run emulators   (в отдельном терминале, оставить работать)
     2) npm run test:cabinets

   Сценарий проверяет, что данные оценщика в реальном времени (через onSnapshot,
   без перезагрузки страницы) становятся видны привязанному банку и залогодателю,
   а Firestore Security Rules не дают постороннему банку увидеть чужой заказ. */
'use strict';

const path = require('path');
const fs = require('fs');
const http = require('http');
const { spawn } = require('child_process');

let pw;
try { pw = require('playwright'); } catch (e) { pw = require('playwright-core'); }

const ROOT = path.resolve(__dirname, '..');
const SHOTS = process.env.E2E_SHOTS || path.join(ROOT, 'test-results-cabinets');
const PORT = Number(process.env.E2E_PORT || 8090);
const BASE = `http://localhost:${PORT}/?e2eEmulators=1`;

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
      req.on('error', () => (n > 0 ? setTimeout(() => tick(n - 1), 200) : reject(new Error('port ' + port + ' not up'))));
    };
    tick(tries);
  });
}

async function signUp(page, { mode = 'signup', role, email, password = 'password123', displayName, org, phone }) {
  await page.waitForSelector('.auth-gate__card', { timeout: 15000 });
  if (mode === 'signup') {
    await page.click('[data-action="auth-mode"][data-mode="signup"]');
    await page.click(`[data-action="auth-role"][data-role="${role}"]`);
    await page.fill('input[name="displayName"]', displayName || 'Тестовый пользователь');
    if (org) {
      const orgSelect = await page.$('select[name="org"]');
      if (orgSelect) await page.selectOption('select[name="org"]', org);
      else await page.fill('input[name="org"]', org);
    }
    if (phone) await page.fill('input[name="phone"]', phone);
  }
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.click('form[data-form="auth"] button[type="submit"]');
  await page.waitForSelector('.auth-gate__card', { state: 'detached', timeout: 15000 });
}

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });

  console.log('Проверка доступности эмуляторов Firebase (auth:9099, firestore:8081)…');
  try {
    await Promise.all([waitPort(9099, 5), waitPort(8081, 5)]);
  } catch (e) {
    console.error('Эмуляторы Firebase не отвечают. Запустите их в отдельном терминале: npm run emulators');
    process.exit(2);
  }

  const server = spawn('python3', ['-m', 'http.server', String(PORT), '-d', ROOT], { stdio: 'ignore' });
  await waitPort(PORT);

  const browser = await pw.chromium.launch(
    process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}
  );

  const stamp = Date.now();
  const bankEmail = `bank-${stamp}@test.local`;
  const otherBankEmail = `otherbank-${stamp}@test.local`;
  const pledgerEmail = `pledger-${stamp}@test.local`;
  const appraiserEmail = `appraiser-${stamp}@test.local`;
  const pledgerPhone = '+7 926 555-01-01';

  const newCtx = async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ru-RU' });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { failed++; console.log('  FAIL  pageerror: ' + e.message); });
    return page;
  };

  try {
    console.log('— Регистрация банка «Сбербанк» —');
    const bankPage = await newCtx();
    await bankPage.goto(BASE, { waitUntil: 'load' });
    await signUp(bankPage, { role: 'bank', email: bankEmail, org: 'Сбербанк', displayName: 'Сбербанк Оператор' });
    await bankPage.waitForSelector('.h1');
    check('банк вошёл, вкладка «Входящие» пуста', (await bankPage.locator('.order-card').count()) === 0);

    console.log('— Регистрация постороннего банка «ВТБ» (проверка изоляции данных) —');
    const otherBankPage = await newCtx();
    await otherBankPage.goto(BASE, { waitUntil: 'load' });
    await signUp(otherBankPage, { role: 'bank', email: otherBankEmail, org: 'ВТБ', displayName: 'ВТБ Оператор' });
    await otherBankPage.waitForSelector('.h1');

    console.log('— Регистрация залогодателя —');
    const pledgerPage = await newCtx();
    await pledgerPage.goto(BASE, { waitUntil: 'load' });
    await signUp(pledgerPage, { role: 'pledger', email: pledgerEmail, phone: pledgerPhone, displayName: 'Иван Залогодатель' });
    await pledgerPage.waitForSelector('.h1');
    check('залогодатель вошёл, объектов пока нет', (await pledgerPage.locator('.order-card, .empty').count()) > 0);

    console.log('— Регистрация оценщика и создание заказа —');
    const appraiserPage = await newCtx();
    await appraiserPage.goto(BASE, { waitUntil: 'load' });
    await signUp(appraiserPage, { role: 'appraiser', email: appraiserEmail, displayName: 'Иванова Анна Сергеевна' });
    await appraiserPage.waitForSelector('.tabbar__btn');

    await appraiserPage.click('[data-action="new-order"]');
    await appraiserPage.waitForSelector('.type-card');
    await appraiserPage.click('[data-type-select="flat"]');
    await appraiserPage.selectOption('select[name="spec_rooms"]', '2');
    await appraiserPage.fill('#order-title-input', 'E2E-квартира для теста кабинетов');
    await appraiserPage.fill('input[name="phone"]', pledgerPhone);
    await appraiserPage.selectOption('select[name="bank"]', 'Сбербанк');
    await appraiserPage.click('form[data-form="order"] button[type="submit"]');
    await appraiserPage.waitForSelector('.order-card');
    check('заказ создан у оценщика', (await appraiserPage.locator('.order-card').count()) >= 1);

    console.log('— Оценщик открывает заказ и достаёт коды приглашения —');
    await appraiserPage.click('.order-card[data-action="open-order"]');
    await appraiserPage.waitForSelector('text=Коды приглашения');
    const bankCode = (await appraiserPage.locator('.kv', { hasText: 'Для банка' }).locator('b').textContent()).trim();
    const pledgerCode = (await appraiserPage.locator('.kv', { hasText: 'Для залогодателя' }).locator('b').textContent()).trim();
    check('коды приглашения сгенерированы (6 символов)', bankCode.length === 6 && pledgerCode.length === 6);
    await appraiserPage.keyboard.press('Escape');
    await appraiserPage.waitForSelector('.sheet', { state: 'detached' }).catch(() => {});

    console.log('— Банк вводит код приглашения и получает доступ к заказу —');
    await bankPage.click('[data-action="redeem-code"]');
    await bankPage.waitForSelector('form[data-form="redeem"]');
    await bankPage.fill('input[name="code"]', bankCode);
    await bankPage.click('form[data-form="redeem"] button[type="submit"]');
    await bankPage.waitForFunction(
      () => document.querySelectorAll('.order-card').length > 0,
      { timeout: 10000 }
    ).catch(() => {});
    await bankPage.screenshot({ path: SHOTS + '/01-bank-incoming.png' });
    check('банк «Сбербанк» увидел заказ после ввода кода', (await bankPage.locator('.order-card').count()) === 1);

    check('посторонний банк «ВТБ» без кода НЕ видит чужой заказ (Firestore Rules)',
      (await otherBankPage.locator('.order-card').count()) === 0);

    console.log('— Залогодатель вводит код приглашения —');
    await pledgerPage.click('[data-action="redeem-code"]');
    await pledgerPage.waitForSelector('form[data-form="redeem"]');
    await pledgerPage.fill('input[name="code"]', pledgerCode);
    await pledgerPage.click('form[data-form="redeem"] button[type="submit"]');
    await pledgerPage.waitForFunction(
      () => document.querySelectorAll('.order-card').length > 0,
      { timeout: 10000 }
    ).catch(() => {});
    await pledgerPage.screenshot({ path: SHOTS + '/02-pledger-order.png' });
    check('залогодатель увидел свой объект после ввода кода', (await pledgerPage.locator('.order-card').count()) === 1);

    console.log('— Повторное использование того же кода банка отклоняется —');
    await bankPage.click('[data-action="redeem-code"]');
    await bankPage.waitForSelector('form[data-form="redeem"]');
    await bankPage.fill('input[name="code"]', bankCode);
    await bankPage.click('form[data-form="redeem"] button[type="submit"]');
    await bankPage.waitForSelector('text=уже использован', { timeout: 10000 });
    check('повторное погашение того же кода отклонено', true);
    await bankPage.keyboard.press('Escape'); // закрыть шторку — редактирование не удалось, sheet не закрывается сам
    await bankPage.waitForSelector('.sheet', { state: 'detached' }).catch(() => {});

    console.log('— Оценщик формирует, подписывает и отправляет отчёт —');
    await appraiserPage.click('[data-tab="reports"]');
    await appraiserPage.click('[data-action="pick-report-order"]');
    await appraiserPage.waitForSelector('[data-action="new-report"]');
    await appraiserPage.click('[data-action="new-report"]');
    await appraiserPage.waitForSelector('form[data-form="report"]');
    await appraiserPage.fill('input[name="marketValue"]', '7500000');
    await appraiserPage.click('form[data-form="report"] button[type="submit"]');
    await appraiserPage.waitForSelector('[data-action="sign-report"]');
    await appraiserPage.click('[data-action="sign-report"]');
    await appraiserPage.waitForSelector('[data-action="verify-report"]');
    await appraiserPage.click('[data-action="verify-report"]');
    await appraiserPage.waitForTimeout(500);
    check('подпись отчёта прошла проверку', (await appraiserPage.locator('text=Подпись действительна').count()) > 0);
    await appraiserPage.click('[data-action="send-report"]');
    await appraiserPage.waitForSelector('text=Отправлен');

    console.log('— Реальное время: банк и залогодатель видят отчёт —');
    await bankPage.click('[data-tab="bankReports"]');
    await bankPage.waitForFunction(() => document.querySelectorAll('.card').length > 0, { timeout: 10000 }).catch(() => {});
    await bankPage.waitForSelector('[data-action="bank-accept"]', { timeout: 10000 });
    check('банк видит поступивший отчёт с суммой', (await bankPage.locator('text=7 500 000').count()) > 0);
    await bankPage.screenshot({ path: SHOTS + '/03-bank-reports.png' });

    await bankPage.click('[data-action="bank-accept"]');
    await bankPage.waitForSelector('text=Принят');
    check('банк принял отчёт', true);

    await pledgerPage.click('[data-tab="pledgerReport"]');
    await pledgerPage.waitForFunction(() => document.body.innerText.includes('7 500 000'), { timeout: 10000 }).catch(() => {});
    check('залогодатель видит итоговую стоимость отчёта', (await pledgerPage.locator('text=7 500 000').count()) > 0);
    await pledgerPage.screenshot({ path: SHOTS + '/04-pledger-report.png' });

    console.log('— Выход из аккаунта —');
    await appraiserPage.keyboard.press('Escape'); // закрыть шторку отчёта перед переходом по вкладкам
    await appraiserPage.waitForSelector('.sheet', { state: 'detached' }).catch(() => {});
    await appraiserPage.click('[data-tab="more"]');
    await appraiserPage.click('[data-action="logout"]');
    await appraiserPage.waitForSelector('.auth-gate__card', { timeout: 10000 });
    check('после выхода снова показан экран входа', true);

  } finally {
    server.kill('SIGKILL');
    await browser.close();
  }

  console.log(`\nИтог: PASS ${passed} / FAIL ${failed}`);
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error('CRASH:', e);
  process.exit(2);
});
