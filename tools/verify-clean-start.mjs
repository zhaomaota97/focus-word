import { chromium } from 'playwright';

const base = process.env.FOCUS_WORD_URL || 'http://127.0.0.1:4173';
const assert = (value, message) => { if (!value) throw new Error(message); };
const browser = await chromium.launch({ headless: true });
const report = { ok: false, base, generatedAt: new Date().toISOString() };
try {
  const context = await browser.newContext({ viewport: { width: 430, height: 900 }, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().includes('401')) errors.push(message.text());
  });
  const response = await page.goto(`${base}/`, { waitUntil: 'networkidle', timeout: 30000 });
  assert(response && response.ok(), `root navigation failed: ${response?.status()}`);
  assert(new URL(page.url()).pathname === '/spa/login', `unexpected entry path: ${page.url()}`);
  assert(await page.locator('#root').count() === 1, 'React root is missing');
  assert(await page.locator('.spa-login').count() === 1, 'login page did not render');
  const health = await page.request.get(`${base}/api-health`);
  assert(health.ok(), `api-health failed: ${health.status()}`);
  const healthBody = await health.json();
  assert(healthBody.ok === true, `api-health payload is invalid: ${JSON.stringify(healthBody)}`);
  assert(errors.length === 0, `browser errors: ${errors.join(' | ')}`);
  report.ok = true;
  report.path = new URL(page.url()).pathname;
  report.health = healthBody;
  if (process.env.FOCUS_WORD_ACCOUNT && process.env.FOCUS_WORD_PASSWORD) {
    await page.goto(`${base}/spa/login?mode=account`, { waitUntil: 'networkidle', timeout: 30000 });
    await page.fill('input[autocomplete="username"]', process.env.FOCUS_WORD_ACCOUNT);
    await page.fill('input[autocomplete="current-password"]', process.env.FOCUS_WORD_PASSWORD);
    await page.click('#cbProtocol2');
    await Promise.all([
      page.waitForURL(/\/spa\/?$/, { timeout: 20000 }),
      page.click('button[type="submit"]'),
    ]);
    await page.locator('.spa-native-page-host').first().waitFor({ state: 'attached', timeout: 20000 });
    report.authenticated = true;
  }
  await context.close();
} finally {
  await browser.close();
}
console.log(JSON.stringify(report, null, 2));
