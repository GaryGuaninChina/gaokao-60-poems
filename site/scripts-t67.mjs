import { chromium } from 'playwright-core';
import { pathToFileURL } from 'url';
import path from 'path';
const url = pathToFileURL(path.resolve('dist/index.html')).href;
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.goto(url);
await page.waitForTimeout(4600);
// 健壮skip：循环直到layer消失且稳定
for (let i = 0; i < 6; i++) {
  if (!(await page.locator('.name-layer').count())) break;
  await page.locator('.name-skip', { hasText: '先不用' }).click().catch(() => {});
  await page.waitForTimeout(1200);
}
// 确保点击不被name-layer拦截：等800ms稳定
await page.waitForTimeout(800);
const names = ['师说', '赤壁赋', '琵琶行并序', '春江花月夜', '陈情表', '过秦论', '蜀道难'];
for (const name of names) {
  let ok = false;
  for (let i = 0; i < 4 && !ok; i++) {
    await page.locator('.pcard-shell', { hasText: name }).first().click({ timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(700);
    ok = await page.evaluate(() => !!document.querySelector('.detail-head'));
  }
  const info = ok ? await page.evaluate(() => {
    const sgs = [...document.querySelectorAll('.sent-gloss')];
    const tips = sgs.filter(s => s.querySelector('.sent-tip'));
    const target = tips[0];
    let src = null, mean = null;
    if (target) {
      src = target.textContent.slice(0, 18);
      target.click();
      mean = target.querySelector('.sent-tip .sent-tip-mean').textContent.slice(0, 40);
    }
    return { 句包: sgs.length, 有译: tips.length, 原句: src, 译: mean };
  }) : '未进入详情';
  console.log(name + ' → ' + JSON.stringify(info));
  await page.locator('.back-btn').click().catch(() => {});
  await page.waitForTimeout(400);
}
console.log('errors:', errors.join(' | ') || '(none)');
await browser.close();
