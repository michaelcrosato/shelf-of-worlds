// What a second visit leaves behind that the first did not: every world is opened three times in one page, and nothing on the picture card may grow with each visit.
// (tests/phones.mjs opens each world once, so a world that forgets a little every time slips through there.)  node tests/leaks.mjs [id id ...]
import { openPage, ok, end } from './page.mjs';
const P = await openPage({ touch: true, w: 412, h: 915, real: true, card: { renderer: 'ANGLE (Qualcomm, Adreno (TM) 619, OpenGL ES 3.2)' } }), { app, gl } = P, ids = process.argv.slice(2).length ? process.argv.slice(2) : app.worlds.map(w => w.id), warn = console.warn; console.warn = (...a) => { if (!/texture units/.test(a[0])) warn(...a); };
for (const id of ids) { const L = []; for (let i = 0; i < 3; i++) { await P.open(id); P.run(1); app.R.render(1 / 60); app.R.render(1 / 60); app.leave(); P.run(.1); L.push(gl.live()); } const [, b, c] = L; ok(c.buf <= b.buf + 1 && c.tex <= b.tex + 1 && c.vao <= b.vao + 1 && c.fb <= b.fb, `${id} gives everything back, every time`, JSON.stringify([b, c])); }
ok(!P.errs.length, 'no errors', P.errs.slice(0, 2).join(' | ')); end('leaks');
