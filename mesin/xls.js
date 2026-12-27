// Membaca dan menambal file Excel 97-2003 (.xls) langsung di browser.
// Hanya sel yang diubah dan nilai tersimpan rumus yang ditulis ulang; gambar, format, dan rumus tidak disentuh.

const AKHIR = 0xFFFFFFFE, BEBAS = 0xFFFFFFFF;
const u16 = (d, o) => d[o] | d[o + 1] << 8;
const u32 = (d, o) => (d[o] | d[o + 1] << 8 | d[o + 2] << 16 | d[o + 3] << 24) >>> 0;
const p16 = (d, o, v) => { d[o] = v & 255; d[o + 1] = v >> 8 & 255; };
const p32 = (d, o, v) => { p16(d, o, v & 0xFFFF); p16(d, o + 2, v >>> 16); };
const f64 = (d, o) => new DataView(d.buffer, d.byteOffset + o, 8).getFloat64(0, true);
const pf64 = (d, o, v) => new DataView(d.buffer, d.byteOffset + o, 8).setFloat64(0, v, true);
const latin = (d, a, b) => { let s = ''; for (; a < b; a++) s += String.fromCharCode(d[a]); return s; };
const lebar = (d, a, b) => { let s = ''; for (; a + 1 < b; a += 2) s += String.fromCharCode(u16(d, a)); return s; };
const angka = v => typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' && isFinite(v) ? Number(v) : null;

export class GalatXls extends Error {}
class Galat { constructor(k) { this.kode = k; } }          // nilai galat Excel, misalnya #REF!
const SEL = new Set([0xFD, 0x06, 0x201, 0x203, 0x27E, 0x205, 0xBE, 0xBD, 0x204]);

export class Xls {
  constructor(byte) {
    this.mentah = new Uint8Array(byte);
    this.#ole();
    this.#rekaman();
    this.#string();
    this.susunIndeks();
  }

  // ---- wadah OLE2 ----
  #ole() {
    const b = this.mentah;
    if (b.length < 1536 || u32(b, 0) !== 0xE011CFD0 || u32(b, 4) !== 0xE11AB1A1)
      throw new GalatXls(b[0] === 0x50 && b[1] === 0x4B
        ? 'File ini berformat .xlsx. Di Excel, pilih Simpan Sebagai, lalu jenis "Excel 97-2003 Workbook (.xls)".'
        : 'File ini bukan Excel .xls.');
    const S = this.S = 1 << u16(b, 30), letak = this.letak = s => (s + 1) * S;
    const daftar = [];
    for (let i = 0; i < 109; i++) { const s = u32(b, 76 + 4 * i); if (s < AKHIR) daftar.push(s); }
    for (let d = u32(b, 68), n = u32(b, 72); n-- > 0 && d < AKHIR;) {
      for (let i = 0; i < S / 4 - 1; i++) { const s = u32(b, letak(d) + 4 * i); if (s < AKHIR) daftar.push(s); }
      d = u32(b, letak(d) + S - 4);
    }
    this.sektorFat = daftar;
    this.fat = [];
    for (const s of daftar) for (let i = 0; i < S / 4; i++) this.fat.push(u32(b, letak(s) + 4 * i));
    const rantai = this.rantai = s => { const r = []; while (s < AKHIR && r.length < 1e6) { r.push(s); s = this.fat[s]; } return r; };
    for (const s of rantai(u32(b, 48))) for (let i = 0; i < S / 128; i++) {
      const o = letak(s) + 128 * i, n = u16(b, o + 64);
      if (n > 2 && ['Workbook', 'Book'].includes(lebar(b, o, o + n - 2))) this.entri = o;
    }
    if (!this.entri) throw new GalatXls('Isi buku kerja tidak ditemukan di file ini.');
    const ukuran = u32(b, this.entri + 0x78), isi = new Uint8Array(ukuran);
    let n = 0;
    for (const s of rantai(u32(b, this.entri + 0x74))) { const k = Math.min(S, ukuran - n); if (k <= 0) break; isi.set(b.subarray(letak(s), letak(s) + k), n); n += k; }
    this.alir = isi;
  }

  // ---- rekaman BIFF ----
  #rekaman() {
    const b = this.alir, R = this.R = [];
    let p = 0;
    while (p + 4 <= b.length) {
      const t = u16(b, p), l = u16(b, p + 2);
      if (!t && !l) break;
      R.push({ p, t, d: b.slice(p + 4, p + 4 + l) });
      p += 4 + l;
    }
    if (!R.length || R[0].t !== 0x809 || u16(R[0].d, 0) !== 0x600) throw new GalatXls('Versi Excel ini terlalu lama. Simpan ulang sebagai Excel 97-2003 (.xls).');
    this.lembar = [];
    for (const { t, d } of R) if (t === 0x85) this.lembar.push({ nama: d[7] & 1 ? lebar(d, 8, 8 + 2 * d[6]) : latin(d, 8, 8 + d[6]), awal: u32(d, 0), tampil: (d[4] & 3) === 0 });
    this.urut = Object.fromEntries(this.lembar.map((l, i) => [l.nama, i]));
    const ek = R.find(x => x.t === 0x17);
    this.xti = [];
    if (ek) for (let i = 0, n = u16(ek.d, 0); i < n; i++) this.xti.push(u16(ek.d, 2 + 6 * i + 2));
  }

  #string() {
    const k = this.R.findIndex(x => x.t === 0xFC), seg = [this.R[k].d];
    for (let j = k + 1; this.R[j].t === 0x3C; j++) seg.push(this.R[j].d);
    const unik = u32(seg[0], 4), hasil = [];
    let i = 0, o = 8, d = seg[0];
    const maju = () => { if (o >= d.length) { d = seg[++i]; o = 0; return true; } return false; };
    for (let n = 0; n < unik; n++) {
      maju();
      let sisa = u16(d, o), f = d[o + 2], rt = 0, ext = 0, s = '';
      o += 3;
      if (f & 8) { rt = u16(d, o); o += 2; }
      if (f & 4) { ext = u32(d, o); o += 4; }
      let w = f & 1;
      while (sisa) {
        if (maju()) { w = d[0] & 1; o = 1; }
        const m = Math.min(sisa, (d.length - o) / (w ? 2 : 1) | 0);
        s += w ? lebar(d, o, o + 2 * m) : latin(d, o, o + m);
        o += m * (w ? 2 : 1); sisa -= m;
      }
      for (let q = 4 * rt + ext; q;) { maju(); const m = Math.min(q, d.length - o); o += m; q -= m; }
      hasil.push(s);
    }
    this.sst = hasil;
    this.noSst = new Map();
    hasil.forEach((s, n) => { if (!this.noSst.has(s)) this.noSst.set(s, n); });
  }

  susunIndeks() {
    this.sel = this.lembar.map(() => new Map());            // baris*256+kolom -> {i, k} (nomor rekaman, urutan dalam rekaman gabungan)
    this.teksRumus = this.lembar.map(() => new Map());
    this.bersama = this.lembar.map(() => new Map());
    this.baris = this.lembar.map(() => new Map());          // nomor baris -> rekaman ROW (tinggi baris)
    const dari = new Map(this.lembar.map((l, i) => [l.awal, i]));
    let kini = -1, dalam = 0;
    this.R.forEach(({ p, t, d }, i) => {
      if (t === 0x809) { if (!dalam) kini = dari.has(p) ? dari.get(p) : -1; dalam++; return; }
      if (t === 0x0A) { dalam--; return; }
      if (kini < 0 || dalam !== 1) return;
      if (t === 0x208) this.baris[kini].set(u16(d, 0), i);
      if (SEL.has(t)) {
        const r = u16(d, 0), c = u16(d, 2);
        if (t === 0xBE || t === 0xBD) { const n = t === 0xBE ? (d.length - 6) / 2 : (d.length - 6) / 6; for (let k = 0; k < n; k++) this.sel[kini].set(r * 256 + c + k, { i, k }); }
        else this.sel[kini].set(r * 256 + c, { i, k: -1 });
        this.terakhir = r * 256 + c;
      } else if (t === 0x207) this.teksRumus[kini].set(this.terakhir, i);
      else if (t === 0x4BC) this.bersama[kini].set(this.terakhir, d);
    });
  }

  no(nama) { const i = this.urut[nama]; if (i === undefined) throw new GalatXls(`Sheet "${nama}" tidak ada di file ini.`); return i; }
  static rk(v) { let x; if (v & 2) x = v >> 2; else { const b = new Uint8Array(8); p32(b, 4, (v & 0xFFFFFFFC) >>> 0); x = f64(b, 0); } return v & 1 ? x / 100 : x; }

  // nilai sel: angka, teks, Galat, atau null
  nilai(sh, r, c) {
    const x = this.sel[sh].get(r * 256 + c);
    if (!x) return null;
    const { t, d } = this.R[x.i];
    if (t === 0xFD) return this.sst[u32(d, 6)];
    if (t === 0x27E) return Xls.rk(u32(d, 6) | 0);
    if (t === 0xBD) return Xls.rk(u32(d, 4 + 6 * x.k + 2) | 0);
    if (t === 0x203) return f64(d, 6);
    if (t === 0x204) return d[8] & 1 ? lebar(d, 9, 9 + 2 * u16(d, 6)) : latin(d, 9, 9 + u16(d, 6));
    if (t === 0x205) return d[7] ? new Galat(d[6]) : !!d[6];
    if (t === 0x06) {
      if (d[12] !== 255 || d[13] !== 255) return f64(d, 6);
      if (d[6] === 0) { const s = this.R[this.teksRumus[sh].get(r * 256 + c)]?.d; return s ? s[2] & 1 ? lebar(s, 3, 3 + 2 * u16(s, 0)) : latin(s, 3, 3 + u16(s, 0)) : ''; }
      if (d[6] === 2) return new Galat(d[8]);
      if (d[6] === 1) return !!d[8];
      return '';
    }
    return null;
  }
  teks(sh, r, c) { const v = this.nilai(sh, r, c); return v === null || v instanceof Galat ? '' : String(v).trim(); }

  tambahString(s) {
    if (this.noSst.has(s)) return this.noSst.get(s);
    const k = this.R.findIndex(x => x.t === 0xFC); let j = k;
    while (this.R[j + 1].t === 0x3C) j++;
    const luas = [...s].some(h => h.charCodeAt(0) > 255), t = new Uint8Array(3 + s.length * (luas ? 2 : 1));
    p16(t, 0, s.length); t[2] = luas ? 1 : 0;
    [...s].forEach((h, i) => luas ? p16(t, 3 + 2 * i, h.charCodeAt(0)) : t[3 + i] = h.charCodeAt(0));
    if (this.R[j].d.length + t.length > 8224) { this.R.splice(j + 1, 0, { p: this.unik(), t: 0x3C, d: t }); this.susunIndeks(); }
    else { const g = new Uint8Array(this.R[j].d.length + t.length); g.set(this.R[j].d); g.set(t, this.R[j].d.length); this.R[j].d = g; }
    const cepat = this.R.findIndex(x => x.t === 0xFF); if (cepat >= 0) { this.R.splice(cepat, 1); this.susunIndeks(); }     // daftar pencarian cepat tidak lagi cocok; Excel membuatnya lagi
    const n = this.sst.length, a = this.R[k].d.slice(); p32(a, 4, n + 1); this.R[k].d = a;
    this.sst.push(s); this.noSst.set(s, n);
    return n;
  }

  // Sel sebagai rekaman sendiri: rekaman gabungan dipecah, sel yang belum ada dibuat dengan format sel di kirinya.
  sendiri(sh, r, c) {
    let x = this.sel[sh].get(r * 256 + c);
    if (!x) {
      let kiri = -1, kanan = 256; for (const k of this.sel[sh].keys()) if (k >> 8 === r) { const q = k & 255; if (q < c && q > kiri) kiri = q; if (q > c && q < kanan) kanan = q; }
      if (kiri < 0 && kanan > 255) { this.#barisBaru(sh, r, c); return this.sel[sh].get(r * 256 + c); }
      const dekat = this.sendiri(sh, r, kiri >= 0 ? kiri : kanan), d = new Uint8Array(6); p16(d, 0, r); p16(d, 2, c); p16(d, 4, u16(this.R[dekat.i].d, 4));
      const baru = { p: this.unik(), t: 0x201, d }; let i = dekat.i;
      if (kiri >= 0) { i++; while ([0x207, 0x4BC, 0x221, 0x236].includes(this.R[i].t)) i++; } else { baru.p = this.R[i].p; this.R[i].p = this.unik(); }
      this.R.splice(i, 0, baru); this.susunIndeks(); return this.sel[sh].get(r * 256 + c);
    }
    const q = this.R[x.i];
    if (q.t === 0xBE || q.t === 0xBD) {
      const awal = u16(q.d, 2), L = q.t === 0xBE ? 2 : 6, jml = (q.d.length - 6) / L, baru = [];
      for (let k = 0; k < jml; k++) {
        const o = 4 + L * k, d = new Uint8Array(q.t === 0xBE ? 6 : 10); p16(d, 0, r); p16(d, 2, awal + k); p16(d, 4, u16(q.d, o));
        if (q.t === 0xBD) d.set(q.d.subarray(o + 2, o + 6), 6);
        baru.push({ p: k ? this.unik() : q.p, t: q.t === 0xBE ? 0x201 : 0x27E, d });
      }
      this.R.splice(x.i, 1, ...baru); this.susunIndeks(); x = this.sel[sh].get(r * 256 + c);
    }
    return x;
  }
  // Baris yang belum punya sel: buat rekaman baris dan satu sel kosong di kolom c, lalu catat di daftar letak baris (DBCELL).
  #barisBaru(sh, r, c) {
    const peta = this.baris[sh], blok = [...peta.keys()].filter(k => k >> 5 === r >> 5).sort((a, b) => a - b), atas = blok.filter(k => k < r).reverse(), isi = new Map();
    for (const [k, x] of this.sel[sh]) isi.set(k >> 8, Math.max(isi.get(k >> 8) ?? -1, x.i)); const dekat = atas.find(k => isi.has(k)); if (dekat === undefined) throw new GalatXls(`Baris ${r + 1} di sheet ${this.lembar[sh].nama} tidak ada di file ini.`);
    let i = isi.get(dekat) + 1; while ([0x207, 0x4BC, 0x221, 0x236].includes(this.R[i].t)) i++;
    let j = i; while (this.R[j].t !== 0xD7 && this.R[j].t !== 0x0A) j++; const D = this.R[j].t === 0xD7 ? this.R[j] : null, sel = { p: this.unik(), t: 0x201, d: new Uint8Array(6) }; p16(sel.d, 0, r); p16(sel.d, 2, c); p16(sel.d, 4, 15);
    if (D && !D.tuju && u32(D.d, 0)) { let o = D.p - u32(D.d, 0) + 20; D.tuju = []; for (let k = 4; k < D.d.length; k += 2) { o += u16(D.d, k); D.tuju.push(o); } }
    const ke = blok.filter(k => k < r).length, sudah = peta.has(r); if (D?.tuju) { D.tuju.splice(ke, sudah ? 1 : 0, sel.p); const d = new Uint8Array(4 + 2 * D.tuju.length); d.set(D.d.subarray(0, 4)); D.d = d; }
    this.R.splice(i, 0, sel); if (!sudah) { const a = peta.get(atas[0]), d = this.R[a].d.slice(); p16(d, 0, r); p16(d, 2, c); p16(d, 4, c + 1); this.R.splice(a + 1, 0, { p: this.unik(), t: 0x208, d }); }
    this.susunIndeks();
  }
  #ganti(sh, r, c, t, ekor) {
    const x = this.sendiri(sh, r, c), q = this.R[x.i], lama = q.t, d = new Uint8Array(6 + ekor); p16(d, 0, r); p16(d, 2, c); p16(d, 4, u16(q.d, 4));
    if (lama === 0x06) {                                     // rumus diganti isi biasa: teks hasilnya ikut dibuang
      if (this.R[x.i + 1]?.t === 0x4BC || this.R[x.i + 1]?.t === 0x221) throw new GalatXls('Sel ini bagian dari rumus bersama.');
      if (this.R[x.i + 1]?.t === 0x207) { this.R.splice(x.i + 1, 1); this.kotor = true; }
    }
    if ((lama === 0xFD) !== (t === 0xFD)) { const k = this.R.find(z => z.t === 0xFC), a = k.d.slice(); p32(a, 0, Math.max(0, u32(a, 0) + (t === 0xFD ? 1 : -1))); k.d = a; }
    q.t = t; q.d = d; if (this.kotor) { this.kotor = false; this.susunIndeks(); } return d;
  }
  // tulis ke satu sel, apa pun isinya sekarang; format sel tetap
  tulisTeks(sh, r, c, s) { const n = this.tambahString(String(s)); p32(this.#ganti(sh, r, c, 0xFD, 4), 6, n); }
  tulisAngka(sh, r, c, v) { pf64(this.#ganti(sh, r, c, 0x203, 8), 6, v); }
  hapusIsi(sh, r, c) { if (this.sel[sh].has(r * 256 + c)) this.#ganti(sh, r, c, 0x201, 0); }
  jenis(sh, r, c) { const x = this.sel[sh].get(r * 256 + c); return !x ? 'tidak ada' : { 6: 'rumus', 0xFD: 'teks', 0x204: 'teks', 0x27E: 'angka', 0xBD: 'angka', 0x203: 'angka', 0x201: 'kosong', 0xBE: 'kosong' }[this.R[x.i].t] || 'lain'; }
  // rumus yang hanya menunjuk satu sel di sheet lain (='KODE GURU'!B16): pindahkan ke baris lain
  arahkan(sh, r, c, baris) {
    const x = this.sel[sh].get(r * 256 + c), q = x && this.R[x.i];
    if (q?.t !== 0x06 || u16(q.d, 20) !== 7 || ![0x3A, 0x5A, 0x7A].includes(q.d[22])) return false;
    q.d = q.d.slice(); p16(q.d, 25, baris); return true;
  }
  // sel yang dirujuk oleh rumus satu rujukan (=jadual!AH61): {sh, r, c} atau null
  rujukan(sh, r, c) {
    const x = this.sel[sh].get(r * 256 + c), q = x && this.R[x.i];
    return q?.t !== 0x06 || u16(q.d, 20) !== 7 || ![0x3A, 0x5A, 0x7A].includes(q.d[22]) ? null : { sh: this.xti[u16(q.d, 23)], r: u16(q.d, 25), c: u16(q.d, 27) & 255 };
  }
  // salin rumus satu rujukan dari sel (ra, ca) ke (r, c), menunjuk baris dan kolom lain; format sel tujuan tetap
  salinRujukan(sh, ra, ca, r, c, { baris, kolom }) {
    if (!this.rujukan(sh, ra, ca)) return false;
    const asal = this.R[this.sel[sh].get(ra * 256 + ca).i].d.slice(), d = this.#ganti(sh, r, c, 0x06, asal.length - 6); d.set(asal.subarray(6), 6); d.fill(0, 6, 14);
    if (baris !== undefined) p16(d, 25, baris); if (kolom !== undefined) p16(d, 27, u16(d, 27) & 0xC000 | kolom); return true;
  }
  // samakan format sel (garis, huruf) dan tinggi baris dengan sel lain
  samakanFormat(sh, r, c, ra, ca) { const i = this.sendiri(sh, ra, ca).i, f = u16(this.R[i].d, 4), q = this.R[this.sendiri(sh, r, c).i]; q.d = q.d.slice(); p16(q.d, 4, f); this.#lebarBaris(sh, r, c); }
  samakanTinggi(sh, r, ra) { const a = this.R[this.baris[sh].get(ra)], b = this.R[this.baris[sh].get(r)]; if (!a || !b) return; b.d = b.d.slice(); p16(b.d, 6, u16(a.d, 6)); p16(b.d, 12, u16(b.d, 12) | 0x40); }
  #lebarBaris(sh, r, c) { const b = this.R[this.baris[sh].get(r)]; if (!b) return; const a = u16(b.d, 2), z = u16(b.d, 4); if (z > a && c >= a && c < z) return; b.d = b.d.slice(); p16(b.d, 2, z > a ? Math.min(a, c) : c); p16(b.d, 4, Math.max(z, c + 1)); }
  unik() { return this._u = (this._u || 0) - 1; }

  // ---- hitung ulang rumus sederhana (rujukan, COUNTIF, IF, SUM, + - * /) ----
  rgce(sh, r, c) {
    const x = this.sel[sh].get(r * 256 + c), { d } = this.R[x.i], n = u16(d, 20), g = d.subarray(22, 22 + n);
    if (g[0] === 1) {
      const a = this.bersama[sh].get(u16(g, 1) * 256 + u16(g, 3));
      return a ? { g: a.subarray(10, 10 + u16(a, 8)), rel: true } : null;
    }
    return { g, rel: false };
  }
  hitungSemua() {
    const memo = new Map(), kunci = (s, r, c) => (s * 65536 + r) * 256 + c, sibuk = new Set(), GAGAL = Symbol();
    const nilai = (s, r, c) => {
      const k = kunci(s, r, c);
      if (memo.has(k)) return memo.get(k);
      const x = this.sel[s].get(r * 256 + c);
      let v = this.nilai(s, r, c);
      if (x && this.R[x.i].t === 0x06 && !sibuk.has(k)) {
        sibuk.add(k);
        try { v = hitung(s, r, c); } catch (e) { if (e !== GAGAL) throw e; }
        sibuk.delete(k);
      }
      memo.set(k, v);
      return v;
    };
    const hitung = (s, r, c) => {
      const f = this.rgce(s, r, c);
      if (!f) throw GAGAL;
      const { g, rel } = f, st = [];
      const rujuk = (sh, rw, cw, n) => {
        let kr = rw, kc = cw & 255;
        if (n) { if (cw & 0x8000) kr = (r + (rw << 16 >> 16)) & 0xFFFF; if (cw & 0x4000) kc = (c + (kc << 24 >> 24)) & 255; }
        return { sh, r1: kr, r2: kr, c1: kc, c2: kc };
      };
      const satu = v => { if (v && v.sh !== undefined) v = nilai(v.sh, v.r1, v.c1); if (v instanceof Galat) throw GAGAL; return v; };
      const ang = v => { v = satu(v); if (v === null || v === '') return 0; const n = angka(v); if (n === null) throw GAGAL; return n; };
      const tiap = (v, fn) => { for (let a = v.r1; a <= v.r2; a++) for (let b = v.c1; b <= v.c2; b++) fn(nilai(v.sh, a, b)); };
      const countif = (R, k) => {
        const q = angka(k), t = String(k ?? '').toLowerCase(); let n = 0;
        tiap(R, v => { if (v === null || v === '' || v instanceof Galat) return; if (q !== null ? angka(v) === q : t && typeof v === 'string' && v.toLowerCase() === t) n++; });
        return n;
      };
      const jumlah = args => { let t = 0; for (const a of args) if (a && a.sh !== undefined) tiap(a, v => { if (v instanceof Galat) throw GAGAL; if (typeof v === 'number') t += v; }); else t += ang(a); return t; };
      for (let o = 0; o < g.length;) {
        const t = g[o++], j = t >= 0x60 ? t - 0x40 : t >= 0x40 ? t - 0x20 : t;
        if (j === 0x24 || j === 0x2C) { st.push(rujuk(s, u16(g, o), u16(g, o + 2), j === 0x2C || rel)); o += 4; }
        else if (j === 0x25 || j === 0x2D) { const n = j === 0x2D || rel, a = rujuk(s, u16(g, o), u16(g, o + 4), n), b = rujuk(s, u16(g, o + 2), u16(g, o + 6), n); st.push({ sh: s, r1: a.r1, r2: b.r1, c1: a.c1, c2: b.c1 }); o += 8; }
        else if (j === 0x3A) { st.push(rujuk(this.xti[u16(g, o)], u16(g, o + 2), u16(g, o + 4), rel)); o += 6; }
        else if (j === 0x3B) { const sh = this.xti[u16(g, o)], a = rujuk(sh, u16(g, o + 2), u16(g, o + 6), rel), b = rujuk(sh, u16(g, o + 4), u16(g, o + 8), rel); st.push({ sh, r1: a.r1, r2: b.r1, c1: a.c1, c2: b.c1 }); o += 10; }
        else if (t === 0x1E) { st.push(u16(g, o)); o += 2; }
        else if (t === 0x1F) { st.push(f64(g, o)); o += 8; }
        else if (t === 0x17) { const n = g[o], w = g[o + 1] & 1; st.push(w ? lebar(g, o + 2, o + 2 + 2 * n) : latin(g, o + 2, o + 2 + n)); o += 2 + n * (w ? 2 : 1); }
        else if (t >= 3 && t <= 6) { const b = ang(st.pop()), a = ang(st.pop()); if (t === 6 && !b) throw GAGAL; st.push(t === 3 ? a + b : t === 4 ? a - b : t === 5 ? a * b : a / b); }
        else if (t >= 9 && t <= 14) { const b = ang(st.pop()), a = ang(st.pop()); st.push([a < b, a <= b, a === b, a >= b, a > b, a !== b][t - 9]); }
        else if (t === 0x15) { /* tanda kurung */ }
        else if (t === 0x19) { const f = g[o], n = u16(g, o + 1); o += 3; if (f & 4) o += 2 * (n + 1); if (f & 16) st.push(jumlah([st.pop()])); }
        else if (j === 0x21) { const n = u16(g, o); o += 2; if (n !== 346) throw GAGAL; const k = satu(st.pop()), R = st.pop(); if (!R || R.sh === undefined) throw GAGAL; st.push(countif(R, k)); }
        else if (j === 0x22) {
          const n = g[o] & 127, i = u16(g, o + 1) & 0x7FFF; o += 3; const a = st.splice(st.length - n);
          if (i === 4) st.push(jumlah(a));
          else if (i === 1) { const u = satu(a[0]); st.push(satu(u === true || angka(u) ? a[1] : n > 2 ? a[2] : false)); }
          else if (i === 346) st.push(countif(a[0], satu(a[1])));
          else throw GAGAL;
        }
        else throw GAGAL;
      }
      let v = st.pop();
      if (v && v.sh !== undefined) v = satu(v);
      return v === null || v === undefined ? 0 : v;
    };
    const beda = [];
    this.sel.forEach((peta, s) => {
      for (const [k, x] of peta) {
        if (this.R[x.i].t !== 0x06) continue;
        const r = k >> 8, c = k & 255, lama = this.nilai(s, r, c), baru = nilai(s, r, c);
        if (baru === lama || baru instanceof Galat || lama instanceof Galat || typeof lama === 'boolean' || typeof baru === 'boolean') continue;
        beda.push({ s, r, c, lama, baru, i: x.i });
      }
    });
    return beda;
  }
  perbaruiRumus() {
    const rekam = v => { const luas = [...v].some(h => h.charCodeAt(0) > 255), d = new Uint8Array(3 + v.length * (luas ? 2 : 1)); p16(d, 0, v.length); d[2] = luas ? 1 : 0; [...v].forEach((h, m) => luas ? p16(d, 3 + 2 * m, h.charCodeAt(0)) : d[3 + m] = h.charCodeAt(0)); return d; };
    const daftar = this.hitungSemua().filter(b => typeof b.baru === 'number' || typeof b.baru === 'string').sort((a, b) => b.i - a.i); let n = 0;
    for (const { baru, i } of daftar) {                      // dari belakang, supaya nomor rekaman di depannya tidak bergeser
      const q = this.R[i], teks = typeof baru === 'string'; let j = i + 1; while ([0x4BC, 0x221, 0x236].includes(this.R[j].t)) j++;
      const ada = this.R[j].t === 0x207; q.d = q.d.slice(); n++;
      if (!teks) pf64(q.d, 6, baru); else { q.d.fill(0, 6, 14); q.d[6] = baru === '' ? 3 : 0; q.d[12] = q.d[13] = 255; }
      if (teks && baru !== '') { if (ada) this.R[j].d = rekam(baru); else this.R.splice(j, 0, { p: this.unik(), t: 0x207, d: rekam(baru) }); } else if (ada) this.R.splice(j, 1);
    }
    this.susunIndeks(); return n;
  }

  // ---- simpan ----
  simpan() {
    for (const q of this.R) if (q.t === 0x1C1) { q.d = q.d.slice(); p32(q.d, 4, 0); }      // Excel menghitung ulang saat dibuka
    const baru = new Map(); let n = 0;
    for (const q of this.R) { baru.set(q.p, n); n += 4 + q.d.length; }
    const isi = new Uint8Array(n); let o = 0;
    for (const q of this.R) {
      let d = q.d;
      if (q.t === 0x85) { d = d.slice(); p32(d, 0, baru.get(u32(d, 0))); }
      else if (q.t === 0x20B) { d = d.slice(); for (let k = 12; k < d.length; k += 4) if (u32(d, k)) p32(d, k, baru.get(u32(d, k))); }
      else if (q.t === 0xD7 && u32(d, 0)) {
        const awal = q.p - u32(d, 0); let lama = awal + 20, dulu = baru.get(awal) + 20;
        d = d.slice();
        for (let k = 4; k < d.length; k += 2) { lama += u16(q.d, k); const kini = baru.get(q.tuju ? q.tuju[(k - 4) / 2] : lama); p16(d, k, kini - dulu); dulu = kini; }
        p32(d, 0, baru.get(q.p) - baru.get(awal));
      }
      p16(isi, o, q.t); p16(isi, o + 2, d.length); isi.set(d, o + 4); o += 4 + d.length;
    }
    const S = this.S, rantai = this.rantai(u32(this.mentah, this.entri + 0x74)); let berkas = this.mentah.slice();
    const pasangFat = (s, v) => { this.fat[s] = v; p32(berkas, this.letak(this.sektorFat[s / (S / 4) | 0]) + 4 * (s % (S / 4)), v); };
    while (rantai.length * S < n) {                          // perlu sektor tambahan
      const luaskan = k => { const perlu = this.letak(k) + S; if (berkas.length < perlu) { const g = new Uint8Array(perlu); g.set(berkas); berkas = g; } };
      let s = this.fat.findIndex(v => v === BEBAS);
      if (s < 0) {                                           // daftar sektor penuh: tambah satu sektor daftar
        const f = this.fat.length; let slot = 0; while (slot < 109 && u32(berkas, 76 + 4 * slot) < AKHIR) slot++; if (slot === 109) throw new GalatXls('File terlalu besar untuk ditulis.');
        for (let k = 0; k < S / 4; k++) this.fat.push(BEBAS); this.sektorFat.push(f); luaskan(f); berkas.fill(255, this.letak(f), this.letak(f) + S);
        p32(berkas, 76 + 4 * slot, f); p32(berkas, 44, u32(berkas, 44) + 1); pasangFat(f, 0xFFFFFFFD); s = f + 1;
      }
      luaskan(s);
      pasangFat(rantai[rantai.length - 1], s); pasangFat(s, AKHIR); rantai.push(s);
    }
    const penuh = new Uint8Array(rantai.length * S); penuh.set(isi);
    rantai.forEach((s, k) => berkas.set(penuh.subarray(k * S, k * S + S), this.letak(s)));
    p32(berkas, this.entri + 0x78, Math.max(n, (rantai.length - 1) * S + 1));
    return berkas;
  }
}
