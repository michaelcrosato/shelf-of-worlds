// Real second threads in Node, in the shape a browser gives them, for tests that ask what is left for the page itself to do.
//   globalThis.Worker = crew();     .started: how many were hired   .busy(): milliseconds of script they have done so far   .fail(): all of them break
import { Worker as Thread } from 'worker_threads';
// what stands in for the inside of a worker: self, postMessage, onmessage, and then the file itself
const INSIDE = `const { parentPort, workerData } = require('worker_threads'); globalThis.self = globalThis; globalThis.postMessage = (m, t) => parentPort.postMessage(m, t); const early = []; parentPort.on('message', d => { if (typeof self.onmessage === 'function') self.onmessage({ data: d }); else early.push(d); }); import(workerData).then(() => { for (const d of early.splice(0)) self.onmessage?.({ data: d }); }, e => { throw e; });`;
export function crew() {
  const all = []; class Worker {
    constructor(url) { Worker.started++; this.onmessage = this.onerror = this.onmessageerror = null; const t = this.t = new Thread(INSIDE, { eval: true, workerData: String(url) }); t.unref(); t.owner = this; t.on('message', d => this.onmessage?.({ data: d })); t.on('error', e => this.onerror?.({ message: String(e), preventDefault() { } })); all.push(t); }
    postMessage(m, t) { this.t.postMessage(m, t); }
    terminate() { this.t.terminate(); }
  }
  Worker.started = 0; /* they all break at once */ Worker.fail = () => { for (const t of all.splice(0)) { t.terminate(); t.owner?.onerror?.({ message: 'broken on purpose', preventDefault() { } }); } }; Worker.busy = () => all.reduce((a, t) => { try { return a + (t.performance.eventLoopUtilization().active || 0); } catch { return a; } }, 0); Worker.end = () => Promise.all(all.map(t => t.terminate())); return Worker;
}
