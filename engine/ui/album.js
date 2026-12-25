// The pictures you kept, in this browser: small copies, a few dozen, the oldest out first. Where a page may keep nothing they stay until it is closed.
//   album.add({ world, title, canvas }) -> 'kept' | 'here' (only while the page is open)    album.list(world?) newest first    album.drop(id)
const LIST = 'playable-worlds:album', PIC = 'playable-worlds:pic:', MOST = 36, WIDE = 640, CAP = 36000;
// a small copy of a canvas as a jpeg address no longer than cap, or '' where that cannot be done
export function small(c, wide = WIDE, cap = CAP) {
  try { const k = Math.min(1, wide / Math.max(c.width, c.height)), s = document.createElement('canvas'); s.width = Math.max(1, Math.round(c.width * k)); s.height = Math.max(1, Math.round(c.height * k)); const g = s.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, s.width, s.height); for (let q = .82; q > .2; q -= .08) { const d = s.toDataURL('image/jpeg', q); if (!/^data:image\/jpeg/.test(d)) return ''; if (d.length <= cap) return d; } return wide > 260 ? small(c, wide * .7, cap) : ''; } catch { return ''; }
}
class Album {
  constructor() { this.here = []; this.gone = new Set(); }
  read() { try { const L = JSON.parse(localStorage.getItem(LIST) || '[]'); return Array.isArray(L) ? L.filter(q => q && q.id && !this.gone.has(q.id)) : []; } catch { return []; } }
  write(L) { localStorage.setItem(LIST, JSON.stringify(L)); }
  add({ world, title, canvas, t = Date.now() }) {
    const src = small(canvas); if (!src) return ''; const it = { id: t.toString(36) + Math.floor(Math.random() * 1296).toString(36), world, title, t, a: Math.round(canvas.width / canvas.height * 1000) / 1000 }; let L = this.read();
    // no room: the oldest make way, one after another
    for (let i = 0; i < 9; i++) { try { while (L.length >= MOST) this.clear(L.shift().id); localStorage.setItem(PIC + it.id, src); this.write([...L, it]); return 'kept'; } catch { this.clear(it.id); if (!L.length) break; this.clear(L.shift().id); try { this.write(L); } catch { break; } } }
    this.here.push({ ...it, src }); if (this.here.length > MOST) this.here.shift(); return 'here';
  }
  clear(id) { try { localStorage.removeItem(PIC + id); } catch { /* nothing was kept then */ } }
  list(world) { return [...this.read(), ...this.here].filter(q => !world || q.world === world).sort((a, b) => b.t - a.t); }
  src(q) { if (q.src) return q.src; try { return localStorage.getItem(PIC + q.id) || ''; } catch { return ''; } }
  drop(id) { this.gone.add(id); this.here = this.here.filter(q => q.id !== id); this.clear(id); try { this.write(this.read()); } catch { /* it is gone from here at least */ } }
}
export const album = new Album();
// ---- a picture as a file of its own. A page inside another page may be kept from handing out files, and then nothing would happen at a press: so it is not offered there
export function mayFile() { try { if (window.top === window.self) return true; const f = window.frameElement; return !!f && (!f.hasAttribute('sandbox') || /allow-downloads/.test(f.getAttribute('sandbox'))); } catch { return false; } }
export const blobOf = src => { const [h, d] = src.split(','), b = atob(d), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Blob([u], { type: /:(.*?);/.exec(h)[1] }); };
// what to do with it: { label, go } or null
export function handing(blob, name) {
  if (!blob) return null; try { const f = new File([blob], name, { type: blob.type }); if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches) return { label: 'Send or save', go: () => navigator.share({ files: [f] }).catch(() => { }) }; } catch { /* then as a file */ }
  return mayFile() ? { label: 'Save as a file', go: () => { const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); } } : null;
}
