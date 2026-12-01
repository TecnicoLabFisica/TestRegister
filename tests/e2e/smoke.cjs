// Mock-mode E2E smoke. Run (repo root):  python3 -m http.server -d site 8765 &
//   npm i --no-save playwright-core && npx playwright-core install chromium   (once per machine)
//   node tests/e2e/smoke.cjs <screenshot-dir>
// Not picked up by `node --test` (no .test. in the name).
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const fs = require('fs');
const assert = require('assert');
const S = process.argv[2];
const base = 'http://localhost:8765/';
const FIX = require('path').join(__dirname, '..', 'fixtures') + '/';
const log = [], errs = [];
const hook = p => { p.on('console', m => { if (m.type()==='error') errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR '+e.message)); };
const txt = async (p, sel) => (await p.innerText(sel)).replace(/\n/g,' | ');
const toast = async p => { await p.waitForSelector('.toast.in'); await p.waitForTimeout(350); return (await p.locator('.toast.in').last().innerText()).replace(/\n/g,' | '); };

async function run(browser, scheme) {
  const L = m => log.push(`[${scheme}] ${m}`);
  const ctx = await browser.newContext({ viewport:{width:390,height:844}, acceptDownloads:true, colorScheme: scheme });
  const page = await ctx.newPage(); hook(page);
  await page.goto(base+'admin.html?api=mock');
  await page.evaluate(()=>localStorage.clear());
  await page.goto(base+'admin.html?api=mock');
  L('mock badge visible='+await page.isVisible('#mode'));
  await page.fill('#key','secret');
  await page.click('#eye'); assert.equal(await page.getAttribute('#key','type'),'text');
  await page.click('#eye'); assert.equal(await page.getAttribute('#key','type'),'password');
  await page.setInputFiles('#fStudents', FIX+'students.csv');
  await page.setInputFiles('#fSups', FIX+'supervisors.csv');
  await page.waitForSelector('#roomsW:not(.hidden)');
  L('dropzone1: '+await txt(page,'#dz1')+' done='+await page.locator('#dz1.done').count());
  L('validation: '+(await txt(page,'#msgs')).slice(0,200)+' setup disabled='+await page.isDisabled('#bSetup'));
  await page.screenshot({path:`${S}/redesign-admin-setup-${scheme}.png`, fullPage:true});
  await page.click('#bSetup');
  await page.waitForSelector('.sheet-back.open .yes'); await page.click('.sheet-back.open .yes');
  await page.waitForSelector('#sec-links:not(.hidden) .sup-card');
  L('setup toast: '+await toast(page,'#toasts'));
  const cards = await page.locator('.sup-card').count();
  await page.fill('#lf','auditorio'); L('links total '+cards+' filtered visible '+await page.locator('.sup-card:visible').count()); await page.fill('#lf','');
  await page.click('.sup-card button.btn'); L('copy btn: '+await page.locator('.sup-card button.btn').first().innerText());
  // email details form: Draft with empty required fields must toast and not open the dialog
  await page.fill('#ed-place','');
  await page.locator('.sup-card:has-text("Supervisor Demo 1") button:has-text("Draft email")').click();
  L('draft w/o details: '+await toast(page,'#toasts')); assert.equal(await page.locator('.sheet-back').count(),0);
  await page.fill('#ed-place','Laboratorio Demo');
  await page.fill('#ed-exam','Prueba Bimestral 9'); await page.fill('#ed-date','2026-12-05');
  await page.fill('#ed-start','11:00'); await page.fill('#ed-end','13:00'); await page.fill('#ed-duration','90'); await page.fill('#ed-pickup','10:50');
  await page.fill('#ed-contact','https://example.test/chat'); await page.fill('#ed-sig','Firma Demo');
  L('subject prefilled from CSV: '+await page.inputValue('#ed-subject'));
  assert((await page.inputValue('#ed-subject')).length>0);
  // personal email (single-supervisor room): pick words, check preview, read the mailto
  await page.locator('.sup-card:has-text("Supervisor Demo 1") button:has-text("Draft email")').click();
  await page.waitForSelector('.sheet-back.open .gsheet');
  assert(await page.isDisabled('.gsheet .sh-btns .primary'));
  await page.click('.gsheet .gword:text-is("Demo")'); await page.click('.gsheet .gword:text-is("Supervisor")');
  await page.click('.gsheet .seg [data-v=Estimada]');
  const pv = await page.innerText('.gsheet .gpv'); L('preview: '+pv);
  assert.equal(pv,'Estimada Prof. Demo Supervisor:');
  await page.screenshot({path:`${S}/redesign-admin-greet-${scheme}.png`});
  const mailto = decodeURIComponent(await page.getAttribute('.gsheet .primary','data-mailto')); L('mailto: '+mailto.slice(0,160));
  const raw = await page.getAttribute('.gsheet .primary','data-mailto');
  if (!raw.startsWith('mailto:sup1%40example.edu?subject=') || !raw.includes('supervisor.html%3Ft%3D') || !mailto.includes('Estimada Prof. Demo Supervisor:')) errs.push('bad mailto');
  await page.click('.gsheet .gword:text-is("Reset")'); assert(await page.isDisabled('.gsheet .sh-btns .primary'));
  await page.keyboard.press('Escape'); await page.waitForTimeout(400); assert.equal(await page.locator('.sheet-back').count(),0);
  // group email (Auditorio 2 has two supervisors): one email, both cards turn into Drafted
  const grpCard = page.locator('.sup-card').first();
  await grpCard.locator('button:has-text("Draft email")').click();
  await page.waitForSelector('.sheet-back.open .gsheet');
  L('group dialog: '+await txt(page,'.gsheet'));
  assert.equal(await page.locator('.gsheet .gperson').count(),2);
  await page.locator('.gsheet .gperson').nth(0).locator('.gword:text-is("Demo")').click();
  assert(await page.isDisabled('.gsheet .sh-btns .primary'));
  await page.locator('.gsheet .gperson').nth(1).locator('.gword:text-is("Demo")').click();
  const g = decodeURIComponent(await page.getAttribute('.gsheet .primary','data-mailto')); L('group mailto: '+g.slice(0,120));
  if (!g.startsWith('mailto:supa1@example.edu,supa2@example.edu?subject=')) errs.push('bad group mailto');
  if ((g.match(/supervisor\.html\?t=/g)||[]).length!==2 || !g.includes('Estimados profesores:')) errs.push('bad group body');
  await page.waitForTimeout(500); await page.screenshot({path:`${S}/redesign-admin-greet-group-${scheme}.png`});
  await page.click('.gsheet .sh-btns .primary'); await page.waitForTimeout(400);
  L('drafted cards: '+await page.locator('.sup-card button.ok:has-text("Drafted")').count());
  assert.equal(await page.locator('.sup-card button.ok:has-text("Drafted")').count(),2);
  L('admin(390) hscroll '+await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
  const link = await page.locator('.sup-card a.linktxt').first().getAttribute('href');

  // not started: supervisor link shows the notice until the admin clicks Start
  const pa = await ctx.newPage(); hook(pa);
  await pa.goto(link); await pa.waitForSelector('#err:not(.hidden)');
  assert((await txt(pa,'#err')).includes('aún no ha comenzado'), 'supervisor not-started text');
  const tok = new URL(link).searchParams.get('t');
  assert(await pa.evaluate(k => localStorage.getItem('tr_session_' + k), tok), 'roster cached before Start');
  await pa.goto(base+'admin.html?api=mock'); await pa.click('#tabs [data-v=dash]'); await pa.waitForSelector('.crow');
  assert.equal(await pa.innerText('#bEnd'), 'Start registration');
  assert.equal(await txt(pa,'#endedPill'), 'Registration not started');
  await pa.click('#bEnd'); await pa.waitForSelector('.sheet-back.open .yes'); await pa.click('.sheet-back.open .yes');
  await pa.waitForSelector('#endedPill.hidden', { state: 'attached' });
  assert.equal(await pa.innerText('#bEnd'), 'End registration');
  await pa.close();
  await page.goto(link);
  await page.waitForSelector('#app:not(.hidden)');
  L('hdr: '+await txt(page,'.top')+' tab='+await page.evaluate(()=>localStorage.tr_sup_tab));
  const submit = async id => { await page.fill('#idIn', id); await page.click('#bGo'); };
  await submit('202600001');
  L('ok toast: '+await toast(page));
  assert((await page.locator('#flash.go.ok').count())===1);
  await page.waitForTimeout(300);
  await page.screenshot({path:`${S}/redesign-sup-scan-${scheme}.png`});
  await submit('202600281');
  await page.waitForSelector('.sheet-back.open');
  L('wrong sheet: '+await txt(page,'.sheet'));
  await page.waitForTimeout(500);
  await page.screenshot({path:`${S}/redesign-sup-sheet-${scheme}.png`});
  await page.click('.sheet-back.open .yes'); await page.waitForTimeout(400);
  await submit('202600001');
  L('dup toast: '+await toast(page));
  await submit('999999999');
  await page.waitForSelector('.sheet-back.open');
  L('unknown sheet: '+await txt(page,'.sheet'));
  await page.click('.sheet-back.open .yes'); await page.waitForTimeout(500);
  L('sync pill: '+await txt(page,'#sync')+' cnt='+await page.innerText('#cnt')+' of='+await page.innerText('#cntOf'));
  await page.waitForTimeout(1200);
  L('cnt after anim='+await page.innerText('#cnt')+' sync='+await txt(page,'#sync'));
  L('recent: '+await txt(page,'#recent'));

  // Lista tab
  await page.click('#tabs [data-v=list]');
  assert.equal(await page.evaluate(()=>localStorage.tr_sup_tab),'list');
  const all = await page.locator('#roster li .row').count();
  L('roster rows '+all+' others: '+await txt(page,'#others'));
  await page.fill('#q','SOFIA'); const sof = await page.locator('#roster li .row').count();
  L('search SOFIA -> '+sof);
  await page.fill('#q','zzzz'); L('empty: '+await txt(page,'#roster')); await page.fill('#q','');
  await page.click('#flt [data-v=missing]'); const miss = await page.locator('#roster li button.row').count();
  await page.click('#flt [data-v=done]'); const done = await page.locator('#roster li .row').count();
  L(`filters: all=${all} missing=${miss} done=${done}`);
  assert.equal(miss+done, all);
  await page.click('#flt [data-v=missing]');
  await page.waitForTimeout(700);
  await page.screenshot({path:`${S}/redesign-sup-list-${scheme}.png`});
  const first = page.locator('#roster li button.row').first();
  const who = (await first.locator('.nm').innerText());
  await first.click();
  await page.waitForSelector('.sheet-back.open');
  L('register sheet: '+await txt(page,'.sheet'));
  await page.click('.sheet-back.open .yes');
  await page.waitForTimeout(500);
  L(`after register missing=${await page.locator('#roster li button.row').count()} (was ${miss}); ${who} -> `+await txt(page,'.toast.in'));
  assert.equal(await page.locator('#roster li button.row').count(), miss-1);
  await page.click('#flt [data-v=all]');
  await page.screenshot({path:`${S}/redesign-sup-list-all-${scheme}.png`, fullPage:false});

  // QR tab
  await page.click('#tabs [data-v=qr]');
  await page.waitForSelector('#qrBox[data-checkin-url]:not([data-checkin-url=""])');
  const url = await page.getAttribute('#qrBox','data-checkin-url');
  L('checkin url '+url+' | '+await page.innerText('#qrCount'));
  await page.waitForTimeout(3600);
  await page.screenshot({path:`${S}/redesign-sup-qr-${scheme}.png`});
  L('dbg '+await page.evaluate(()=>{const o=[];document.querySelectorAll('body *').forEach(e=>{if(e.scrollWidth>e.clientWidth+0 && e.clientWidth>0)o.push(e.tagName+'.'+e.className+'#'+e.id+' '+e.scrollWidth+'/'+e.clientWidth)});return o.slice(0,8).join(' ; ')}));L('sup hscroll '+await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth&&e.getBoundingClientRect().width>0).slice(0,5).map(e=>e.tagName+'.'+e.className+'#'+e.id+' '+Math.round(e.getBoundingClientRect().right)).join(', ')+' sw='+document.documentElement.scrollWidth));
  // tab restore
  await page.reload(); await page.waitForSelector('#app:not(.hidden)');
  L('restored tab qr visible='+await page.isVisible('#tab-qr'));
  await page.click('#tabs [data-v=scan]');

  // check-in
  const p2 = await ctx.newPage(); hook(p2);
  await p2.goto(url);
  await p2.screenshot({path:`${S}/redesign-checkin-form-${scheme}.png`});
  await p2.fill('#idIn','202600008'); await p2.click('#go');
  await p2.waitForSelector('#result.ok');
  await p2.waitForTimeout(900);
  L('checkin: '+await txt(p2,'#result'));
  await p2.screenshot({path:`${S}/redesign-checkin-ok-${scheme}.png`});
  await p2.click('#again'); await p2.fill('#idIn','202600008'); await p2.click('#go'); await p2.waitForSelector('#result.info');
  L('checkin dup: '+await txt(p2,'#result'));
  await p2.click('#again'); await p2.fill('#idIn','202600288'); await p2.click('#go'); await p2.waitForSelector('#result.warn'); await p2.waitForTimeout(800);
  L('checkin wrong room: '+await txt(p2,'#result'));
  await p2.screenshot({path:`${S}/redesign-checkin-wrong-${scheme}.png`});
  await p2.goto(base+'checkin.html?api=mock&c=E26%2FP5%2FAuditorio%202&k=bad');
  await p2.fill('#idIn','202600015'); await p2.click('#go'); await p2.waitForSelector('#result.bad'); await p2.waitForTimeout(800);
  L('bad code: '+await txt(p2,'#result'));
  await p2.screenshot({path:`${S}/redesign-checkin-expired-${scheme}.png`});
  await p2.goto(url); await p2.evaluate(()=>{window.__forceOffline=true}); await p2.fill('#idIn','202600015'); await p2.click('#go');
  await p2.waitForTimeout(500); L('offline retry: '+await txt(p2,'#result'));
  await p2.goto(base+'checkin.html?api=mock'); L('bad link: '+await txt(p2,'#result'));

  // error screen + landing
  await p2.goto(base+'supervisor.html?api=mock&t=nope'); await p2.waitForSelector('#err:not(.hidden)');
  L('err screen: '+await txt(p2,'#err'));
  await p2.screenshot({path:`${S}/redesign-sup-error-${scheme}.png`});
  await p2.goto(base+'index.html'); L('index hscroll '+await p2.evaluate(()=>document.documentElement.scrollWidth>innerWidth)+' tiles '+await p2.locator('.tile').count());
  await p2.screenshot({path:`${S}/redesign-index-${scheme}.png`});

  // admin dashboard desktop
  await p2.setViewportSize({width:1280,height:800});
  await p2.goto(base+'admin.html?api=mock');
  L('admin restored tab: '+await p2.evaluate(()=>localStorage.tr_admin_tab));
  await p2.click('#tabs [data-v=dash]');
  await p2.waitForSelector('.crow');
  await p2.waitForTimeout(1200);
  L('kpis: '+await txt(p2,'#kpis')+' upd='+await p2.innerText('#upd'));
  await p2.click('.chead >> nth=0'); await p2.waitForTimeout(600);
  assert(await p2.locator('.crow.open').count()===1);
  L('expanded: '+(await txt(p2,'.crow.open')).slice(0,400));
  await p2.click('#sort [data-v=absent]'); await p2.click('#sort [data-v=pct]');
  L('first room by pct: '+await p2.locator('.crow .cn').first().innerText());
  await p2.fill('#sq','sofía demo 2'); L('search by name: '+(await txt(p2,'#sres')).slice(0,300));
  await p2.fill('#sq','202600281'); L('search wrong-room id: '+(await txt(p2,'#sres')).slice(0,300));
  await p2.fill('#sq','999999999'); L('search unknown id: '+(await txt(p2,'#sres')).slice(0,300));
  await p2.fill('#sq','202600008');
  await p2.mouse.move(0,0); await p2.waitForTimeout(500);
  await p2.screenshot({path:`${S}/redesign-admin-dash-${scheme}.png`});
  await p2.click('.chead >> nth=0');
  await p2.screenshot({path:`${S}/redesign-admin-links-${scheme}.png`});
  await p2.click('#auto'); L('auto checked='+await p2.isChecked('#auto'));
  const [dl] = await Promise.all([p2.waitForEvent('download'), p2.click('#bCsv')]);
  const csv = fs.readFileSync(await dl.path(),'utf8');
  L('csv '+dl.suggestedFilename()+' lines '+csv.split('\n').length);
  // end registration -> supervisor and check-in are closed, dashboard keeps counts, reopen restores
  const CLOSED = 'El registro de asistencia ha finalizado.';
  const supUrl = page.url();
  await p2.click('#bEnd'); await p2.waitForSelector('.sheet-back.open .yes'); await p2.click('.sheet-back.open .yes');
  await p2.waitForSelector('#endedPill:not(.hidden)');
  L('ended: '+await txt(p2,'#endedPill')+' | btn='+await p2.innerText('#bEnd'));
  assert.equal(await p2.innerText('#bEnd'), 'Reopen registration');
  await p2.goto(supUrl); await p2.waitForSelector('#err:not(.hidden)');
  assert((await txt(p2,'#err')).includes(CLOSED), 'supervisor closed text');
  await p2.goto(url); await p2.fill('#idIn','202600015'); await p2.click('#go'); await p2.waitForSelector('#result.bad');
  assert((await txt(p2,'#result')).includes(CLOSED), 'checkin closed text');
  await p2.goto(base+'admin.html?api=mock'); await p2.click('#tabs [data-v=dash]'); await p2.waitForSelector('.crow');
  L('kpis while closed: '+await txt(p2,'#kpis'));
  await p2.waitForSelector('#endedPill:not(.hidden)');
  await p2.click('#bEnd'); await p2.waitForSelector('.sheet-back.open .yes'); await p2.click('.sheet-back.open .yes');
  await p2.waitForSelector('#endedPill.hidden', { state: 'attached' });
  assert.equal(await p2.innerText('#bEnd'), 'End registration');
  await p2.goto(supUrl); await p2.waitForSelector('#app:not(.hidden)');
  L('reopened: supervisor page works');
  await p2.goto(base+'admin.html?api=mock'); await p2.click('#tabs [data-v=dash]'); await p2.waitForSelector('.crow');
  await p2.click('#tabs [data-v=links]'); await p2.click('#bLoad'); await p2.waitForSelector('.sup-card');
  await p2.screenshot({path:`${S}/redesign-admin-links-${scheme}.png`});
  await ctx.close();
}

// ---- camera scan: Chromium's fake camera plays an MJPEG of a synthetic QR; one browser per QR text ----
const QRLIB = fs.readFileSync(require('path').join(__dirname, '..', '..', 'site', 'vendor', 'qrcode-generator-1.4.4.js'), 'utf8');
const CASES = [ // all names/IDs come from tests/fixtures/students.csv (202600001 is in E26/P5/Auditorio 2)
  { k: 'id', text: '202600001', sheet: /Registrar a Ana Testsson 1\?/ },
  { k: 'enrollment', text: '202600001/ANA TESTSSON 1/(XXX00) CARRERA DEMO/MATRICULADO-2026-A', sheet: /Registrar a Ana Testsson 1\?/ },
  { k: 'name', text: 'Nombre: ANA TESTSSON 1 - Cédula: 0000000000- Fecha de Consulta: Mon Nov 30 2026 16:26:21 GMT-0500 (hora de Ecuador)', sheet: /Registrar a Ana Testsson 1\?/ },
  { k: 'name-unlisted', text: 'Nombre: NADIE NOEXISTE - Cédula: 0000000000- Fecha de Consulta: Mon Nov 30 2026', sheet: /No encontrado/ },
  { k: 'garbage', text: 'https://example.test/not-a-card', toast: /Código QR no reconocido/ },
];
async function scanRun(scheme, c) {
  const L = m => log.push(`[${scheme}/scan:${c.k}] ${m}`);
  // render the QR as a 640x480 JPEG, repeated as MJPEG frames
  const tmp = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox'] });
  const qp = await tmp.newPage({ viewport: { width: 640, height: 480 } });
  await qp.setContent('<body style="margin:0;background:#fff"><div id=b style="width:640px;height:480px;display:flex;align-items:center;justify-content:center"></div></body>');
  await qp.addScriptTag({ content: QRLIB });
  await qp.evaluate(t => { const q = qrcode(0, 'L'); q.addData(t); q.make(); document.getElementById('b').innerHTML = q.createSvgTag({ cellSize: 7, margin: 4, scalable: false }); }, c.text);
  const jpg = await qp.screenshot({ type: 'jpeg', quality: 95 }); await tmp.close();
  const file = `${S}/fake-cam-${c.k}.mjpeg`; fs.writeFileSync(file, Buffer.concat(Array(10).fill(jpg)));
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${file}`] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme, permissions: ['camera'] });
  const page = await ctx.newPage(); hook(page);
  try {
    await page.goto(base + 'admin.html?api=mock');
    await page.fill('#key', 'secret');
    await page.setInputFiles('#fStudents', FIX + 'students.csv'); await page.setInputFiles('#fSups', FIX + 'supervisors.csv');
    await page.waitForSelector('#roomsW:not(.hidden)'); await page.click('#bSetup');
    await page.waitForSelector('.sheet-back.open .yes'); await page.click('.sheet-back.open .yes');
    await page.waitForSelector('.sup-card');
    await page.click('#tabs [data-v=dash]'); await page.waitForSelector('.crow');
    await page.click('#bEnd'); await page.waitForSelector('.sheet-back.open .yes'); await page.click('.sheet-back.open .yes');
    await page.waitForSelector('#endedPill.hidden', { state: 'attached' });
    await page.click('#tabs [data-v=links]'); await page.waitForSelector('.sup-card');
    await page.goto(await page.locator('.sup-card a.linktxt').first().getAttribute('href'));
    await page.waitForSelector('#app:not(.hidden)');
    await page.click('#bScan');
    if (c.toast) {
      const t = await toast(page); L('toast: ' + t); assert(c.toast.test(t), t);
    } else {
      await page.waitForSelector('.sheet-back.open', { timeout: 15000 }); await page.waitForTimeout(400);
      const sh = await txt(page, '.sheet'); L('sheet: ' + sh); assert(c.sheet.test(sh), sh);
      if (c.k === 'name-unlisted') {
        assert.equal(await page.locator('.sheet-back.open .no').count(), 0); // single "Entendido" button
        await page.screenshot({ path: `${S}/scan-${c.k}-${scheme}.png` });
        await page.click('.sheet-back.open .yes');
      } else {
        await page.screenshot({ path: `${S}/scan-${c.k}-${scheme}.png` });
        await page.click('.sheet-back.open .yes');
        const t = await toast(page); L('registered: ' + t); assert(/Ana Testsson 1/.test(t));
        assert((await txt(page, '#recent')).includes('Ana Testsson 1'));
      }
    }
  } finally { await ctx.close(); await browser.close(); }
}
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args:['--no-sandbox'] });
  for (const scheme of ['light','dark']) await run(browser, scheme);
  for (const scheme of ['light','dark']) for (const c of CASES) await scanRun(scheme, c);
  log.push('errors: '+JSON.stringify(errs));
  console.log(log.join('\n'));
  await browser.close();
  if (errs.length) process.exit(2);
})().catch(e=>{console.log(log.join('\n'));console.error('FAIL',e);process.exit(1)});
