// one shape at a time, beside the page
import { sorted } from './cells.js';
self.onmessage = e => { const { id, shape, o } = e.data; let r; try { const g = sorted(shape, o); while (!(r = g.next()).done); const t = r.value.table; self.postMessage({ id, ...r.value }, [r.value.index.buffer, t.box.buffer, t.at.buffer, t.num.buffer]); } catch (x) { self.postMessage({ id, bad: String(x) }); } };
self.postMessage({ id: 0 }); // here, and ready
