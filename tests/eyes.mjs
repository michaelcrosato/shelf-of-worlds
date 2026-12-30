// Pictures from a real browser, for looking at: the first screen, menus, a book page, or any world, at any size.
// node tests/eyes.mjs "phone:#market" "small,big:pick" "laptop:#shelf;key:Escape;wait:800"      sizes : place ; step ; step
// Places: pick (the first screen) or #world. Steps: key:NAME, click:SELECTOR or click:SELECTOR=words, tap:x,y, wait:ms, eval:code, shot (one is always taken at the end).
// With LOG=1 each picture is also printed as text, small, so that a run on GitHub can be looked at from its log.
import { chromium } from 'playwright'; import fs from 'fs'; import { serve } from '../tools/serve.mjs';
const SIZES = { tv: [1920, 1080], laptop: [1280, 720], phone: [390, 844, 1], side: [844, 390, 1], small: [320, 568, 1] }, out = 'shots/eyes'; fs.mkdirSync(out, { recursive: true }); const srv = await serve(8124);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let n = 0, bad = 0;
for (const job of process.argv.slice(2)) {
  const [head, ...steps] = job.split(';'), i = head.indexOf(':'), place = head.slice(i + 1).trim(), sizes = head.slice(0, i).split(',').map(s => s.trim()), big = sizes.includes('big');
  for (const size of sizes.filter(s => SIZES[s])) {
    const [w, h, touch] = SIZES[size], c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: !!touch, isMobile: !!touch, deviceScaleFactor: 1 }), p = await c.newPage(), name = () => `${String(++n).padStart(2, '0')}-${size}-${place.replace(/[^a-z]/g, '') || 'pick'}`;
    p.on('pageerror', e => { bad++; console.log('NO ', size, place, e.message); }); p.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) { bad++; console.log('NO ', size, place, m.text().slice(0, 300)); } });
    await p.addInitScript(o => { try { if (!localStorage.getItem('playable-worlds:settings')) localStorage.setItem('playable-worlds:settings', JSON.stringify(o)); } catch { } let q = [], held = 0; const r = requestAnimationFrame.bind(globalThis); globalThis.requestAnimationFrame = f => held ? q.push(f) : r(f); globalThis.hold = () => { held = 1; }; globalThis.go = () => { held = 0; for (const f of q.splice(0)) r(f); }; }, { quality: 'low', ...(big ? { text: 'big' } : {}) });
    await p.goto('http://localhost:8124/' + (place.startsWith('#') ? place : '')); if (place.startsWith('#')) await p.waitForFunction(() => document.getElementById('load').hidden && !document.getElementById('hud').classList.contains('hide'), null, { timeout: 240000 }).catch(() => { bad++; console.log('NO ', place, 'did not open'); }); await p.waitForTimeout(2500);
    const shot = async () => { const f = `${out}/${name()}.jpg`; await p.evaluate(() => hold()); await p.waitForTimeout(400); await p.screenshot({ path: f, type: 'jpeg', quality: 55, timeout: 90000 }).catch(e => { bad++; console.log('NO ', f, e.message.split('\n')[0]); }); await p.evaluate(() => go()); if (process.env.LOG && fs.existsSync(f)) console.log('IMG', f.split('/').pop().slice(0, -4), fs.readFileSync(f).toString('base64')); };
    for (const s of steps) { const k = s.indexOf(':'), what = (k < 0 ? s : s.slice(0, k)).trim(), v = k < 0 ? '' : s.slice(k + 1); try { if (what === 'key') await p.keyboard.press(v); else if (what === 'click') { const [sel, words] = v.split('='); await p.locator(sel, words ? { hasText: words } : {}).first().click({ timeout: 8000 }); } else if (what === 'tap') await p.touchscreen.tap(...v.split(',').map(Number)); else if (what === 'wait') await p.waitForTimeout(+v); else if (what === 'eval') await p.evaluate(v); else if (what === 'shot') await shot(); } catch (e) { bad++; console.log('NO ', size, place, s, e.message.split('\n')[0]); } await p.waitForTimeout(350); }
    await shot(); await c.close();
  }
}
await b.close(); srv.close(); console.log(bad ? 'something was wrong' : 'looked'); process.exit(bad ? 1 : 0);
