// 截我的平台新 UI，用于和目标站对比
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE = process.env.BASE || 'http://127.0.0.1:8787';
const OUT = path.resolve('shots/clone');
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 管理员登录凭据只能从环境变量读取，没有就报错退出，不留默认值
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error('缺少必需环境变量 ADMIN_EMAIL / ADMIN_PASSWORD，请先设置再运行本脚本');
  process.exit(1);
}

const PAGES = [
  ['home', '/home'],
  ['create', '/create'],
  ['history', '/history'],
  ['pricing', '/pricing'],
];

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars'],
  defaultViewport: { width: 1440, height: 900 },
});

try {
  const page = await browser.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });

  await page.goto(BASE + '/login', { waitUntil: 'networkidle0' });
  await page.type('input[type=email]', ADMIN_EMAIL);
  await page.type('input[type=password]', ADMIN_PASSWORD);
  await page.click('button[type=submit]');
  await page.waitForFunction(() => location.pathname === '/home', { timeout: 15000 });
  await sleep(1500);

  for (const [name, route] of PAGES) {
    if (route !== '/home') await page.goto(BASE + route, { waitUntil: 'networkidle0' });
    await sleep(1400);
    await page.screenshot({ path: path.join(OUT, `${name}.png`) });
    console.log('📸', name);
  }

  console.log(errs.length ? '\n⚠️ 错误:\n' + [...new Set(errs)].slice(0, 6).join('\n') : '\n✅ 无错误');
} finally {
  await browser.close();
}
