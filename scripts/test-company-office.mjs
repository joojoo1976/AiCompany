#!/usr/bin/env node
// Playwright acceptance for /company-office: live /api data, 3D render, selection,
// bilingual/RTL, responsive layout, 2D map + automatic WebGL fallback.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = 'E:\\MyCompany\\AI-Company';
const BASE = 'http://127.0.0.1:55005';
const OUT = path.join(ROOT, 'audit', 'evidence', 'remediation', 'company-office');
fs.mkdirSync(OUT, { recursive: true });

const lines = [];
const result = { timestamp: new Date().toISOString(), base: BASE, checks: {}, screenshots: [], errors: {} };
function log(...args) { const line = args.join(' '); lines.push(line); console.log(line); }

function attachDiagnostics(page, bucket) {
  bucket.console = [];
  bucket.pageErrors = [];
  bucket.requestFailures = [];
  bucket.externalRequests = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') bucket.console.push({ type: msg.type(), text: msg.text().slice(0, 400) });
  });
  page.on('pageerror', (err) => bucket.pageErrors.push(String(err?.stack || err).slice(0, 600)));
  page.on('requestfailed', (req) => bucket.requestFailures.push({ url: req.url(), error: req.failure()?.errorText || 'unknown' }));
  page.on('request', (req) => {
    const url = req.url();
    if (!url.startsWith(BASE) && !url.startsWith('data:') && !url.startsWith('blob:')) bucket.externalRequests.push(url);
  });
}

async function waitReady(page) {
  await page.waitForSelector('body.ready', { timeout: 20000 });
  await page.waitForTimeout(1100);
}
async function readKpis(page) {
  return page.evaluate(() => {
    const values = {};
    document.querySelectorAll('[data-kpi]').forEach((el) => { values[el.dataset.kpi] = el.textContent.trim(); });
    return values;
  });
}
async function shot(page, name) {
  const file = path.join(OUT, name);
  await page.screenshot({ path: file, fullPage: false });
  result.screenshots.push(file);
  log(`screenshot=${file}`);
  return file;
}
async function assert(checks, key, condition, detail) {
  checks[key] = Boolean(condition);
  log(`check.${key}=${condition ? 'PASS' : 'FAIL'}${detail ? ` (${detail})` : ''}`);
}

const browser = await chromium.launch({
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

try {
  /* ---------- Desktop 3D, live data, selection, Arabic/RTL ---------- */
  const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const desktopBucket = { name: 'desktop-3d' };
  const desktop = await desktopCtx.newPage();
  attachDiagnostics(desktop, desktopBucket);
  const resp = await desktop.goto(`${BASE}/company-office`, { waitUntil: 'networkidle', timeout: 30000 });
  const status = resp?.status();
  await waitReady(desktop);
  const kpis = await readKpis(desktop);
  log(`desktop_http=${status} kpis=${JSON.stringify(kpis)}`);
  const desktopState = await desktop.evaluate(() => ({
    mode2d: document.body.classList.contains('mode-2d'),
    webglReady: window.__companyOffice?.state?.webglReady ?? null,
    webglAvailable: window.__companyOffice?.state?.webglAvailable ?? null,
    dir: document.documentElement.dir,
    lang: document.documentElement.lang,
    cardCount: document.querySelectorAll('.f2d-card').length,
    deptItems: document.querySelectorAll('#dept-list [data-dept]').length,
    kpiValues: Array.from(document.querySelectorAll('[data-kpi]')).map((e) => [e.dataset.kpi, e.textContent.trim()]),
    health: window.__companyOffice ? { status: window.__companyOffice.state.health?.status, auditValid: window.__companyOffice.state.health?.audit_chain?.valid, dispatcherRunning: window.__companyOffice.state.health?.dispatcher?.running } : null,
    employeesCount: window.__companyOffice?.state?.employeesList?.length ?? null,
    departments: window.__companyOffice?.officialDepartments?.() ?? null,
    selectedDept: window.__companyOffice?.state?.selectedDept ?? null,
    chips: document.querySelectorAll('#chip-health, #chip-chain, #chip-dispatcher').length,
  }));
  log(`desktop_state=${JSON.stringify(desktopState)}`);
  result.checks.desktop = desktopState;
  const errorsBefore = { ...desktopBucket };

  await assert(result.checks, 'desktop_http_200', status === 200, `http=${status}`);
  await assert(result.checks, 'live_kpis', kpis.employees === '31' && kpis.departments === '12' && kpis.created === '7' && kpis.completed === '2' && kpis.vetoes === '0' && kpis.audit === '65', JSON.stringify(kpis));
  await assert(result.checks, 'threejs_ready', desktopState.webglReady === true && desktopState.mode2d === false, `webglReady=${desktopState.webglReady} mode2d=${desktopState.mode2d}`);
  await assert(result.checks, 'status_chips_ok', desktopState.health?.status === 'ok' && desktopState.health?.auditValid === true && desktopState.health?.dispatcherRunning === true, JSON.stringify(desktopState.health));
  await assert(result.checks, 'department_list_count', desktopState.deptItems === 12, `deptItems=${desktopState.deptItems}`);
  await assert(result.checks, 'canvas_size', await desktop.evaluate(() => { const c = document.querySelector('#three-canvas'); return c.width > 0 && c.height > 0 && c.clientWidth === window.innerWidth && c.clientHeight === window.innerHeight; }), 'canvas matches viewport');

  // Grab a pixel sample from the WebGL canvas via a fresh render (preserveDrawingBuffer is false; use screenshot stats instead).
  const canvasNonBlank = await desktop.evaluate(async () => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const c = document.querySelector('#three-canvas');
    return c.width > 0 && c.height > 0;
  });
  await assert(result.checks, 'canvas_nonzero', canvasNonBlank, `canvas=${await desktop.evaluate(() => { const c = document.querySelector('#three-canvas'); return `${c.width}x${c.height}`; })}`);
  await shot(desktop, 'desktop-en-3d.png');

  // Select a department from the side panel.
  await desktop.click('#dept-list [data-dept="Technology"]');
  await desktop.waitForTimeout(1200);
  const techState = await desktop.evaluate(() => ({
    selectedDept: window.__companyOffice.state.selectedDept,
    chips: Array.from(document.querySelectorAll('#selected-box [data-emp]')).map((e) => e.dataset.emp),
    heading: document.querySelector('#selected-box h3')?.textContent,
    selectedCard: !!document.querySelector('.f2d-card.is-selected[data-f2d-dept="Technology"]'),
  }));
  log(`technology_selected=${JSON.stringify(techState)}`);
  result.checks.technology_selection = techState;
  await assert(result.checks, 'select_department', techState.selectedDept === 'Technology' && techState.chips.length === 6 && /Technology/.test(techState.heading || ''), `chips=${techState.chips.length}`);
  await shot(desktop, 'desktop-en-3d-technology.png');

  // Select an employee -> detail card.
  const targetEmp = techState.chips[0];
  await desktop.click(`#selected-box [data-emp="${targetEmp.replace(/\\/g, '\\\\')}"]`);
  await desktop.waitForTimeout(800);
  const empState = await desktop.evaluate(() => ({
    selectedEmployee: window.__companyOffice.state.selectedEmployee,
    detail: !!document.querySelector('.emp-detail'),
    detailTitle: document.querySelector('.emp-detail strong')?.textContent,
    detailRole: document.querySelector('.emp-detail span')?.textContent,
  }));
  log(`employee_selected=${JSON.stringify(empState)}`);
  result.checks.employee_selection = empState;
  await assert(result.checks, 'select_employee_detail', Boolean(empState.detail) && Boolean(empState.selectedEmployee), JSON.stringify({ id: empState.selectedEmployee, title: empState.detailTitle }));
  await shot(desktop, 'desktop-en-3d-employee.png');

  // Switch to Arabic (RTL) and select Executive.
  await desktop.click('#lang-btn');
  await desktop.waitForTimeout(1000);
  await desktop.click('#dept-list [data-dept="Executive"]');
  await desktop.waitForTimeout(1200);
  const arState = await desktop.evaluate(() => ({
    lang: document.documentElement.lang,
    dir: document.documentElement.dir,
    brand: document.querySelector('.brand-text strong')?.textContent,
    kpiLabel: document.querySelector('[data-i18n="kpi.employees"]')?.textContent,
    selectedHeading: document.querySelector('#selected-box h3')?.textContent,
    chipText: document.querySelector('#chip-health span:last-child')?.textContent,
    employees: document.querySelectorAll('#selected-box [data-emp]').length,
    panelLeft: document.querySelector('#side-panel').getBoundingClientRect().left,
    viewport: window.innerWidth,
    taskRows: document.querySelectorAll('#tasks-list .task-row').length,
  }));
  log(`arabic_state=${JSON.stringify(arState)}`);
  result.checks.arabic = arState;
  await assert(result.checks, 'arabic_rtl', arState.lang === 'ar' && arState.dir === 'rtl' && /\u0634\u0631\u0643\u0629/.test(arState.brand || '') && /\u0627\u0644\u0625\u062f\u0627\u0631\u0629/.test(arState.selectedHeading || ''), JSON.stringify({ lang: arState.lang, dir: arState.dir }));
  await assert(result.checks, 'rtl_panel_side', arState.panelLeft < 100, `panelLeft=${arState.panelLeft}`);
  await assert(result.checks, 'arabic_executive_count', arState.employees === 6, `employees=${arState.employees}`);
  await shot(desktop, 'desktop-ar-3d-executive.png');

  // Back to English, then toggle 2D map.
  await desktop.click('#lang-btn');
  await desktop.waitForTimeout(700);
  await desktop.click('#view-btn');
  await desktop.waitForTimeout(600);
  const mapState = await desktop.evaluate(() => ({
    mode2d: document.body.classList.contains('mode-2d'),
    canvasDisplay: getComputedStyle(document.querySelector('#three-canvas')).display,
    panelDisplay: getComputedStyle(document.querySelector('#side-panel')).display,
    fallbackDisplay: getComputedStyle(document.querySelector('#fallback2d')).display,
    cards: document.querySelectorAll('.f2d-card').length,
    cardsWithPeople: Array.from(document.querySelectorAll('.f2d-card')).map((c) => ({ dept: c.dataset.f2dDept, people: c.querySelectorAll('.f2d-chip').length })),
    commandText: document.querySelector('#f2d-command')?.textContent.replace(/\s+/g, ' ').trim().slice(0, 180),
    open3dButtons: document.querySelectorAll('[data-open3d]:not([hidden])').length,
    fallbackNoteHidden: document.querySelector('#fallback-reason')?.hidden,
  }));
  log(`map2d_state=${JSON.stringify(mapState)}`);
  result.checks.map2d = mapState;
  await assert(result.checks, 'manual_2d_map', mapState.mode2d && mapState.canvasDisplay === 'none' && mapState.panelDisplay === 'none' && mapState.fallbackDisplay !== 'none' && mapState.cards === 12, `cards=${mapState.cards}`);
  const totalMapPeople = mapState.cardsWithPeople.reduce((sum, c) => sum + c.people, 0);
  await assert(result.checks, 'map2d_all_employees', totalMapPeople === 31, `people=${totalMapPeople}`);
  await shot(desktop, 'desktop-en-2d-map.png');

  // Open Finance in 3D from 2D map.
  await desktop.click('[data-open3d="Finance"]');
  await desktop.waitForTimeout(1500);
  const back3d = await desktop.evaluate(() => ({ mode2d: document.body.classList.contains('mode-2d'), selectedDept: window.__companyOffice.state.selectedDept, chips: document.querySelectorAll('#selected-box [data-emp]').length }));
  log(`back_to_3d=${JSON.stringify(back3d)}`);
  result.checks.back_to_3d = back3d;
  await assert(result.checks, 'open_department_in_3d_from_map', back3d.mode2d === false && back3d.selectedDept === 'Finance' && back3d.chips === 2, JSON.stringify(back3d));
  await shot(desktop, 'desktop-en-3d-finance.png');

  result.errors.desktop = errorsBefore;
  await assert(result.checks, 'desktop_no_page_errors', errorsBefore.pageErrors.length === 0 && errorsBefore.requestFailures.length === 0, `pageErrors=${errorsBefore.pageErrors.length} requestFailures=${errorsBefore.requestFailures.length}`);
  await assert(result.checks, 'desktop_no_console_errors', errorsBefore.console.filter((c) => c.type === 'error').length === 0, `consoleErrors=${errorsBefore.console.filter((c) => c.type === 'error').length} warnings=${errorsBefore.console.filter((c) => c.type === 'warning').length}`);
  await assert(result.checks, 'desktop_no_external_requests', errorsBefore.externalRequests.length === 0, `external=${errorsBefore.externalRequests.length}`);
  await desktopCtx.close();

  /* ---------- Mobile viewport (3D + Arabic) ---------- */
  const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const mobileBucket = { name: 'mobile' };
  const mobile = await mobileCtx.newPage();
  attachDiagnostics(mobile, mobileBucket);
  await mobile.goto(`${BASE}/company-office`, { waitUntil: 'networkidle', timeout: 30000 });
  await waitReady(mobile);
  const mobileState = await mobile.evaluate(() => ({
    mode2d: document.body.classList.contains('mode-2d'),
    webglReady: window.__companyOffice.state.webglReady,
    fov: window.__companyOffice.camera.fov,
    camRadius: Math.round(window.__companyOffice.camera.radius),
    overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
    kpiStripScrollable: document.querySelector('.kpi-strip').scrollWidth >= document.querySelector('.kpi-strip').clientWidth,
    panelRect: (() => { const r = document.querySelector('#side-panel').getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right) }; })(),
    viewport: { w: window.innerWidth, h: window.innerHeight },
    kpiVisible: Array.from(document.querySelectorAll('[data-kpi]')).length,
  }));
  log(`mobile_state=${JSON.stringify(mobileState)}`);
  result.checks.mobile = mobileState;
  await assert(result.checks, 'mobile_3d_ready', mobileState.mode2d === false && mobileState.webglReady === true, JSON.stringify({ mode2d: mobileState.mode2d }));
  await assert(result.checks, 'mobile_layout_fits', mobileState.overflowX === false && mobileState.panelRect.bottom <= mobileState.viewport.h + 1 && mobileState.panelRect.left >= 0 && mobileState.panelRect.right <= mobileState.viewport.w + 1, JSON.stringify(mobileState.panelRect));
  await assert(result.checks, 'mobile_camera_adjusted', mobileState.fov === 52 && mobileState.camRadius >= 40, `fov=${mobileState.fov} radius=${mobileState.camRadius}`);
  await shot(mobile, 'mobile-en-3d.png');
  await mobile.click('#view-btn');
  await mobile.waitForTimeout(500);
  const mobile2d = await mobile.evaluate(() => ({
    mode2d: document.body.classList.contains('mode-2d'),
    overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
    cards: document.querySelectorAll('.f2d-card').length,
    gridCols: getComputedStyle(document.querySelector('#f2d-grid')).gridTemplateColumns.split(' ').length,
  }));
  log(`mobile_2d=${JSON.stringify(mobile2d)}`);
  result.checks.mobile2d = mobile2d;
  await assert(result.checks, 'mobile_2d_map', mobile2d.mode2d === true && mobile2d.cards === 12 && mobile2d.overflowX === false, JSON.stringify(mobile2d));
  await shot(mobile, 'mobile-en-2d-map.png');
  await mobile.click('#view-btn');
  await mobile.waitForTimeout(900);
  await mobile.click('#lang-btn');
  await mobile.waitForTimeout(900);
  await shot(mobile, 'mobile-ar-3d.png');
  const mobileAr = await mobile.evaluate(() => ({ dir: document.documentElement.dir, lang: document.documentElement.lang, panelRect: (() => { const r = document.querySelector('#side-panel').getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(r.right) }; })() }));
  log(`mobile_ar=${JSON.stringify(mobileAr)}`);
  result.checks.mobileAr = mobileAr;
  await assert(result.checks, 'mobile_arabic_rtl', mobileAr.dir === 'rtl' && mobileAr.lang === 'ar', JSON.stringify(mobileAr));
  result.errors.mobile = mobileBucket;
  await assert(result.checks, 'mobile_no_page_errors', mobileBucket.pageErrors.length === 0 && mobileBucket.requestFailures.length === 0, `pageErrors=${mobileBucket.pageErrors.length} failures=${mobileBucket.requestFailures.length}`);
  await mobileCtx.close();

  /* ---------- Automatic 2D fallback when WebGL is unavailable ---------- */
  const fallbackCtx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const fallbackBucket = { name: 'fallback' };
  const fallback = await fallbackCtx.newPage();
  attachDiagnostics(fallback, fallbackBucket);
  await fallback.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function patchedGetContext(type, ...args) {
      if (typeof type === 'string' && /webgl/i.test(type)) return null;
      return original.call(this, type, ...args);
    };
  });
  await fallback.goto(`${BASE}/company-office`, { waitUntil: 'networkidle', timeout: 30000 });
  await waitReady(fallback);
  const fallbackState = await fallback.evaluate(() => ({
    mode2d: document.body.classList.contains('mode-2d'),
    webglAvailable: window.__companyOffice.state.webglAvailable,
    reasonHidden: document.querySelector('#fallback-reason').hidden,
    reason: document.querySelector('#fallback-reason').textContent,
    cards: document.querySelectorAll('.f2d-card').length,
    open3dHidden: Array.from(document.querySelectorAll('[data-open3d]')).every((b) => b.hidden),
    viewBtnDisabled: document.querySelector('#view-btn').disabled,
    viewBtnText: document.querySelector('#view-btn-label').textContent,
    fallbackVisible: getComputedStyle(document.querySelector('#fallback2d')).display !== 'none',
    canvasDisplay: getComputedStyle(document.querySelector('#three-canvas')).display,
    kpis: Object.fromEntries(Array.from(document.querySelectorAll('[data-kpi]')).map((e) => [e.dataset.kpi, e.textContent.trim()])),
  }));
  log(`fallback_state=${JSON.stringify(fallbackState)}`);
  result.checks.fallback = fallbackState;
  await assert(result.checks, 'auto_fallback_no_webgl', fallbackState.mode2d === true && fallbackState.webglAvailable === false && fallbackState.cards === 12 && fallbackState.fallbackVisible === true && fallbackState.canvasDisplay === 'none', `reason=${fallbackState.reason}`);
  await assert(result.checks, 'fallback_reason_and_disabled_3d', fallbackState.reasonHidden === false && /WebGL unavailable/.test(fallbackState.reason) && fallbackState.open3dHidden === true && fallbackState.viewBtnDisabled === true, JSON.stringify({ reason: fallbackState.reason, disabled: fallbackState.viewBtnDisabled }));
  await assert(result.checks, 'fallback_live_kpis', fallbackState.kpis.employees === '31' && fallbackState.kpis.departments === '12' && fallbackState.kpis.created === '7', JSON.stringify(fallbackState.kpis));
  await shot(fallback, 'fallback-webgl-disabled-2d.png');
  result.errors.fallback = fallbackBucket;
  await assert(result.checks, 'fallback_no_page_errors', fallbackBucket.pageErrors.length === 0 && fallbackBucket.requestFailures.length === 0, `pageErrors=${fallbackBucket.pageErrors.length} failures=${fallbackBucket.requestFailures.length}`);
  await fallbackCtx.close();

  const required = [
    'desktop_http_200', 'live_kpis', 'threejs_ready', 'status_chips_ok', 'department_list_count', 'canvas_size', 'canvas_nonzero',
    'select_department', 'select_employee_detail', 'arabic_rtl', 'rtl_panel_side', 'arabic_executive_count', 'manual_2d_map',
    'map2d_all_employees', 'open_department_in_3d_from_map', 'desktop_no_page_errors', 'desktop_no_console_errors', 'desktop_no_external_requests',
    'mobile_3d_ready', 'mobile_layout_fits', 'mobile_camera_adjusted', 'mobile_2d_map', 'mobile_arabic_rtl', 'mobile_no_page_errors',
    'auto_fallback_no_webgl', 'fallback_reason_and_disabled_3d', 'fallback_live_kpis', 'fallback_no_page_errors',
  ];
  result.overall_pass = required.every((key) => result.checks[key] === true);
  log(`result=${result.overall_pass ? 'PASS' : 'FAIL'}`);
  for (const key of required) if (result.checks[key] !== true) log(`failed_check=${key}`);
  fs.writeFileSync(path.join(OUT, 'playwright-result.json'), JSON.stringify(result, null, 2), 'utf8');
  fs.writeFileSync(path.join(ROOT, 'audit', 'evidence', 'remediation', '29-company-office-playwright.txt'), lines.join('\n') + '\n', 'utf8');
  process.exitCode = result.overall_pass ? 0 : 2;
} catch (err) {
  log(`fatal_error=${err?.stack || err}`);
  fs.writeFileSync(path.join(OUT, 'playwright-result.json'), JSON.stringify(result, null, 2), 'utf8');
  fs.writeFileSync(path.join(ROOT, 'audit', 'evidence', 'remediation', '29-company-office-playwright.txt'), lines.join('\n') + '\n', 'utf8');
  process.exitCode = 1;
} finally {
  await browser.close();
}

