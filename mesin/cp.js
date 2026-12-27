// Penghubung ke mesin CP-SAT (Google OR-Tools, versi WebAssembly): menyandikan model dan membaca hasilnya.

class Buf {
  constructor(n = 1024) { this.b = new Uint8Array(n); this.n = 0; }
  siap(k) { if (this.n + k > this.b.length) { const g = new Uint8Array(Math.max(this.b.length * 2, this.n + k)); g.set(this.b.subarray(0, this.n)); this.b = g; } }
  v(x) {
    this.siap(10);
    if (x >= 0) { while (x > 127) { this.b[this.n++] = x % 128 | 128; x = Math.floor(x / 128); } this.b[this.n++] = x; }
    else { let y = BigInt.asUintN(64, BigInt(x)); while (y > 127n) { this.b[this.n++] = Number(y & 127n) | 128; y >>= 7n; } this.b[this.n++] = Number(y); }
  }
  isi(no, q) { this.v(no * 8 + 2); this.v(q.n); this.siap(q.n); this.b.set(q.b.subarray(0, q.n), this.n); this.n += q.n; }
  daftar(no, arr) { const t = Buf.t; t.n = 0; for (const x of arr) t.v(x); this.isi(no, t); }
  f64(no, x) { this.v(no * 8 + 1); this.siap(8); new DataView(this.b.buffer).setFloat64(this.n, x, true); this.n += 8; }
  hasil() { return this.b.slice(0, this.n); }
}
Buf.t = new Buf();

export const BANYAK = 1e9;

export class Model {
  constructor() { this.nv = 0; this.vars = new Buf(1 << 16); this.kend = new Buf(1 << 18); this.obj = null; this.hv = []; this.hx = []; this.a = new Buf(); this.c = new Buf(); }
  int(lo, hi) { const a = this.a; a.n = 0; a.daftar(2, [lo, hi]); this.vars.isi(2, a); return this.nv++; }
  bool() { return this.int(0, 1); }
  #bool(no, lit) { const { a, c } = this; a.n = 0; a.daftar(1, lit); c.n = 0; c.isi(no, a); this.kend.isi(3, c); }
  tepat1(l) { this.#bool(29, l); }
  maks1(l) { if (l.length > 1) this.#bool(26, l); }
  atau(l) { this.#bool(3, l); }
  bukan(x) { return -x - 1; }
  lin(v, k, lo, hi) { const { a, c } = this; a.n = 0; a.daftar(1, v); a.daftar(2, k); a.daftar(3, [lo, hi]); c.n = 0; c.isi(12, a); this.kend.isi(3, c); }
  minimalkan(v, k, maks) { this.obj = { v, k, maks }; }
  duga(v, x) { this.hv.push(v); this.hx.push(x); }
  byte() {
    const b = new Buf(this.vars.n + this.kend.n + 1024), a = new Buf();
    for (const q of [this.vars, this.kend]) { b.siap(q.n); b.b.set(q.b.subarray(0, q.n), b.n); b.n += q.n; }
    if (this.obj) { a.daftar(1, this.obj.v); a.daftar(4, this.obj.k); if (this.obj.maks !== undefined) a.daftar(5, [-BANYAK, this.obj.maks]); b.isi(4, a); }
    if (this.hv.length) { a.n = 0; a.daftar(1, this.hv); a.daftar(2, this.hx); b.isi(6, a); }
    return b.hasil();
  }
}

const STATUS = ['TAKTAHU', 'SALAH', 'ADA', 'MUSTAHIL', 'OPTIMAL'];
function bacaJawaban(d) {
  const h = { status: 'TAKTAHU', nilai: null, biaya: 0, bawah: 0 }; let o = 0;
  const v = () => { let x = 0, m = 1, b; do { b = d[o++]; x += (b & 127) * m; m *= 128; } while (b & 128); return x; };
  while (o < d.length) {
    const t = v(), no = t >>> 3, w = t & 7;
    if (w === 0) { const x = v(); if (no === 1) h.status = STATUS[x]; }
    else if (w === 1) { const x = new DataView(d.buffer, d.byteOffset + o, 8).getFloat64(0, true); o += 8; if (no === 3) h.biaya = x; else if (no === 4) h.bawah = x; }
    else if (w === 2) { const n = v(), e = o + n; if (no === 2) { h.nilai = []; while (o < e) h.nilai.push(v()); } o = e; }
    else if (w === 5) o += 4; else break;
  }
  if (h.status !== 'ADA' && h.status !== 'OPTIMAL') h.nilai = null;
  return h;
}

/** mod: modul WASM yang sudah siap. Hasil: fungsi (model, {detik, benih, ...}, saatAda?) => jawaban. */
export function pemecah(mod) {
  return (model, op, saatAda) => {
    const mb = model.byte(), q = new Buf();
    q.f64(36, op.detik); q.v(206 * 8); q.v(1); q.v(31 * 8); q.v(op.benih || 1);
    if (op.linier !== undefined) { q.v(90 * 8); q.v(op.linier); }
    if (op.selang) { q.v(136 * 8); q.v(1); }
    if (op.pertama) { q.v(98 * 8); q.v(1); }
    if (op.simetri !== undefined) { q.v(183 * 8); q.v(op.simetri); }
    if (op.duga) { q.v(167 * 8); q.v(1); }
    const pb = q.hasil(), a = mod._malloc(mb.length); mod.HEAPU8.set(mb, a);
    const b = mod._malloc(pb.length); mod.HEAPU8.set(pb, b);
    if (saatAda) mod.__cpsatOnSolution = by => saatAda(bacaJawaban(by.slice()));
    try {
      const n = mod._solve(a, mb.length, b, pb.length, saatAda ? 1 : 0), p = mod._get_result_ptr();
      const r = bacaJawaban(mod.HEAPU8.slice(p, p + n)); mod._free_result(); return r;
    } finally { mod._free(a); mod._free(b); delete mod.__cpsatOnSolution; }
  };
}
