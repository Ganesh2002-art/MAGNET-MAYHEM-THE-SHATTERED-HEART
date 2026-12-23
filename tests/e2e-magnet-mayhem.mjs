import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('/usr/local/share/bun-global/node_modules/playwright-core');

const BASE_URL = 'http://localhost:3000';
const CHROME_PATH = '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell';
const SHOT_DIR = path.resolve('tests/screenshots');
fs.mkdirSync(SHOT_DIR, { recursive: true });

const mode = process.argv[2] || 'all';
const results = [];
function record(name, pass, detail = '') {
  results.push({ name, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'} | ${name}${detail ? ` — ${detail}` : ''}`);
}

async function run() {
  const consoleErrors = [];
  const consoleWarnings = [];
  const pageErrors = [];
  const httpErrors = [];

  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
    ],
  });

  const attachListeners = (page, prefix = '') => {
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(`${prefix}${m.text()}`);
      if (m.type() === 'warning') consoleWarnings.push(`${prefix}${m.text()}`);
    });
    page.on('pageerror', (e) => pageErrors.push(`${prefix}${e.message}`));
    page.on('response', (r) => {
      if (r.status() >= 400) httpErrors.push(`${prefix}${r.status()} ${r.url()}`);
    });
  };

  try {
    if (mode === 'all' || mode === 'a') {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
      const page = await ctx.newPage();
      page.setDefaultTimeout(20000);
      attachListeners(page);

      await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'Play', exact: true }).waitFor({ state: 'visible' });
      await page.waitForTimeout(2200);
      const box = await page.locator('canvas').first().boundingBox();
      record('Title screen renders & canvas mounted', Boolean(box && box.width >= 300 && box.height >= 200), box ? `${Math.round(box.width)}x${Math.round(box.height)}` : 'none');
      await page.screenshot({ path: path.join(SHOT_DIR, '01_title_desktop.png') });

      await page.getByRole('button', { name: 'Open settings' }).click();
      await page.getByRole('heading', { name: 'Settings' }).waitFor({ state: 'visible' });
      await page.getByRole('button', { name: /Screen Shake/i }).click();
      const shakeOff = await page.getByText('OFF').first().isVisible();
      await page.getByRole('button', { name: /Screen Shake/i }).click();
      await page.keyboard.press('Escape');
      record('Settings modal toggle & Escape close', shakeOff && (await page.getByRole('heading', { name: 'Settings' }).isHidden()));

      await page.getByRole('button', { name: 'Play', exact: true }).click();
      await page.getByRole('banner').getByText('ACT I', { exact: true }).waitFor({ state: 'visible' });
      await page.waitForTimeout(1600);
      const healthAria = await page.getByRole('status').getAttribute('aria-label');
      record('Act I HUD renders (Health 5, PULL)', Boolean(healthAria?.includes('Health 5') && (await page.getByRole('button', { name: /Polarity PULL/i }).isVisible())));
      await page.screenshot({ path: path.join(SHOT_DIR, '02_act1_gameplay.png') });

      const readEnergy = async () => Number((await page.locator('header .font-mono-num').first().innerText()).trim());
      const e0 = await readEnergy();
      await page.keyboard.down('KeyD');
      await page.waitForTimeout(900);
      await page.keyboard.press('Space');
      await page.waitForTimeout(400);
      await page.keyboard.press('KeyJ');
      await page.waitForTimeout(200);
      const pushOk = await page.getByRole('button', { name: /Polarity PUSH/i }).isVisible();
      await page.keyboard.press('KeyE');
      await page.waitForTimeout(150);
      const e1 = await readEnergy();
      await page.keyboard.up('KeyD');
      record('Polarity flip KeyJ -> PUSH', pushOk);
      record('Magnetic pulse KeyE consumes energy', e1 < e0, `${e0} -> ${e1}`);
      await page.screenshot({ path: path.join(SHOT_DIR, '03_act1_push_pulse.png') });

      await page.getByRole('button', { name: 'Pause' }).click();
      await page.getByRole('heading', { name: 'Paused' }).waitFor({ state: 'visible' });
      const bannerHiddenOnPause = await page.getByText('The Awakening', { exact: true }).isHidden();
      await page.getByRole('button', { name: 'Restart Act' }).click();
      await page.waitForTimeout(500);
      record('Pause hides intro banner & Restart Act resets state', bannerHiddenOnPause && (await page.getByRole('button', { name: /Polarity PULL/i }).isVisible()));
      await ctx.close();
    }

    if (mode === 'all' || mode === 'b') {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
      const page = await ctx.newPage();
      page.setDefaultTimeout(20000);
      attachListeners(page);

      await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => {
        window.localStorage.setItem(
          'magnet_mayhem_shattered_heart_v1',
          JSON.stringify({
            currentAct: 4,
            unlockedAct: 4,
            checkpointId: null,
            bestScore: 1450,
            score: 820,
            shardsCollected: ['1:s1_1', '1:s1_2'],
            relicsCollected: ['1:r1_canopy'],
            actStats: { '1': { completed: true } },
            gameCompleted: false,
          })
        );
      });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: /Continue · Act IV/i }).waitFor({ state: 'visible' });
      await page.screenshot({ path: path.join(SHOT_DIR, '14_title_continue_roman.png') });
      record('localStorage persistence & Roman Continue label', (await page.getByText('Best 1450').isVisible()) && (await page.getByText('Shards 2/12').isVisible()) && (await page.getByText('Relics 1/4').isVisible()));

      await page.getByRole('button', { name: 'Acts', exact: true }).click();
      await page.getByRole('button', { name: /The Broken Passage/i }).click();
      await page.getByRole('banner').getByText('ACT II', { exact: true }).waitFor({ state: 'visible' });
      await page.waitForTimeout(1600);
      await page.screenshot({ path: path.join(SHOT_DIR, '04_act2_ruins.png') });
      record('Act II (The Broken Passage) renders', true);

      await page.getByRole('button', { name: 'Pause' }).click();
      await page.getByRole('button', { name: 'Main Menu' }).click();
      await page.getByRole('button', { name: 'Acts', exact: true }).click();
      await page.getByRole('button', { name: /The Magnetic Storm/i }).click();
      await page.getByRole('banner').getByText('ACT III', { exact: true }).waitFor({ state: 'visible' });
      await page.waitForTimeout(1600);
      const windVis = await page.getByText(/Wind:/i).isVisible();
      await page.screenshot({ path: path.join(SHOT_DIR, '05_act3_storm.png') });
      record('Act III (The Magnetic Storm) wind polarity HUD', windVis);

      await page.getByRole('button', { name: 'Pause' }).click();
      await page.getByRole('button', { name: 'Main Menu' }).click();
      await page.getByRole('button', { name: 'Acts', exact: true }).click();
      await page.getByRole('button', { name: /The Shattered Heart/i }).click();
      await page.getByRole('banner').getByText('ACT IV', { exact: true }).waitFor({ state: 'visible' });
      await page.waitForTimeout(900);
      await page.keyboard.down('KeyD');
      let bossVis = false;
      const t0 = Date.now();
      while (Date.now() - t0 < 28000) {
        bossVis = await page.getByText(/PHASE 1/i).isVisible().catch(() => false);
        if (bossVis) break;
        await page.waitForTimeout(500);
      }
      await page.keyboard.up('KeyD');
      await page.waitForTimeout(700);
      await page.screenshot({ path: path.join(SHOT_DIR, '06_act4_boss.png') });
      record('Act IV Iron Warden boss triggers', bossVis || (await page.getByText(/PHASE 1/i).isVisible().catch(() => false)), `${Date.now() - t0}ms`);
      await ctx.close();
    }

    if (mode === 'all' || mode === 'c') {
      const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
      const mp = await mCtx.newPage();
      mp.setDefaultTimeout(20000);
      attachListeners(mp, '[mobile] ');

      await mp.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
      const rotateHeading = mp.getByRole('heading', { name: 'Rotate to Landscape' });
      await rotateHeading.waitFor({ state: 'visible' });
      await mp.screenshot({ path: path.join(SHOT_DIR, '21_portrait_rotate_prompt.png') });
      await mp.getByRole('button', { name: 'Continue in Portrait' }).click();
      await rotateHeading.waitFor({ state: 'hidden' });
      await mp.getByRole('button', { name: 'Play', exact: true }).waitFor({ state: 'visible' });
      const tOverflow = await mp.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
      await mp.getByRole('button', { name: 'Play', exact: true }).click();
      await mp.getByRole('banner').getByText('ACT I', { exact: true }).waitFor({ state: 'visible' });
      await mp.waitForTimeout(1400);
      const hOverflow = await mp.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
      const touch = {
        left: await mp.getByRole('button', { name: 'Move left' }).isVisible(),
        right: await mp.getByRole('button', { name: 'Move right' }).isVisible(),
        pulse: await mp.getByRole('button', { name: 'Magnetic pulse' }).isVisible(),
        flip: await mp.getByRole('button', { name: 'Flip polarity' }).isVisible(),
        jump: await mp.getByRole('button', { name: 'Jump' }).isVisible(),
      };
      await mp.screenshot({ path: path.join(SHOT_DIR, '07_mobile_hud.png') });
      record('Mobile 390x844 Rotate prompt, HUD, touch controls & zero overflow', !tOverflow && !hOverflow && Object.values(touch).every(Boolean), JSON.stringify({ tOverflow, hOverflow, touch }));
      await mCtx.close();
    }
  } finally {
    await browser.close();
  }

  const passed = results.filter((r) => r.pass).length;
  console.log(`\nSUMMARY (${mode}): ${passed}/${results.length} passed | consoleErrors=${consoleErrors.length} warnings=${consoleWarnings.length} pageErrors=${pageErrors.length} httpErrors=${httpErrors.length}`);
  if (consoleErrors.length) console.log('CONSOLE_ERRORS:\n' + consoleErrors.join('\n'));
  if (consoleWarnings.length) console.log('CONSOLE_WARNINGS:\n' + consoleWarnings.join('\n'));
  if (pageErrors.length) console.log('PAGE_ERRORS:\n' + pageErrors.join('\n'));
  if (httpErrors.length) console.log('HTTP_ERRORS:\n' + httpErrors.join('\n'));
  if (passed < results.length || consoleErrors.length || pageErrors.length || httpErrors.length) {
    process.exitCode = 1;
  }
}

run().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
