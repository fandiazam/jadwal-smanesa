// Penyusun jadwal: menerjemahkan aturan menjadi model, menyusun dari nol, dan memperbaiki sedikit demi sedikit.
import { batas, pola, minHari, bolehMulai, rangkaian } from './inti.js?v=37b2fbbf';
import { Model, BANYAK } from './cp.js?v=37b2fbbf';
import { rapikanBeban } from './beban.js?v=37b2fbbf';

const BOBOT = { kurang: 1000, min: 30, c: 6, s: 4, ubah: 1, geser: 3 };

/** Data yang tidak berubah selama penyusunan. */
export function siapkan(p, dasar) {
  const guru = [...new Set(p.beban.map(b => b[0]))], gi = new Map(guru.map((t, i) => [t, i])), nk = p.kelas.length;
  const R = p.beban.map(([t, k, h]) => ({ t, g: gi.get(t), k, h, pola: pola(p, t, h) }));
  const W = guru.map(t => p.hari.map((_, d) => batas(p, t, d))), min = guru.map(t => minHari(p, t));
  const jamKelas = p.kelas.map(() => 0); R.forEach(r => { jamKelas[r.k] += r.h; });
  const slot = p.hari.reduce((n, h) => n + h.jam, 0), penuh = jamKelas.map(n => n === slot);
  const cari = new Map(R.map((r, i) => [r.t + '|' + r.k, i]));
  const P = { p, guru, R, W, min, penuh, slot, cari, dasar, nk, hari: p.hari, maafMin: new Set(), maafPecah: new Set() };
  if (dasar) {                                             // mode ubah sesedikit mungkin
    R.forEach(q => { q.asal = dasar.map(h => h.reduce((n, b) => n + (b[q.k] === q.t), 0)); });      // jam semula tiap hari
    const S = dariGrid(P, dasar).S, jam = new Map();
    S.forEach((B, r) => { for (const [d, L] of B) jam.set(R[r].g * 5 + d, (jam.get(R[r].g * 5 + d) || 0) + L); if (R[r].pola[1] && B.filter(b => b[1] === 1).length > R[r].pola[0][1]) P.maafPecah.add(r); });
    for (const [k, n] of jam) if (n < min[k / 5 | 0]) P.maafMin.add(k);
  }
  return P;
}
const biayaMin = (P, g, d) => P.maafMin.has(g * 5 + d) ? 0 : BOBOT.min, biayaPecah = (P, r) => P.maafPecah.has(r) ? 0 : P.R[r].pola[1].biaya;
export const jadwalKosong = P => P.R.map(() => []);

/** Jadwal (grid) -> daftar blok yang sah; pelajaran yang melanggar dilepas supaya ditempatkan ulang. */
export function dariGrid(P, grid) {
  const S = jadwalKosong(P), lepas = [], isiG = new Map(), jamG = new Map();
  const B = rangkaian(P.p, grid).map(b => ({ ...b, r: P.cari.get(b.t + '|' + b.k) }));
  const perR = new Map(); for (const b of B) if (b.r === undefined) lepas.push(b); else (perR.get(b.r) || perR.set(b.r, []).get(b.r)).push(b);
  const calon = [];
  for (const [r, L] of perR) {                              // cocokkan pecahan jam dengan pola yang paling banyak tertampung
    const q = P.R[r]; let baik = null;
    for (const po of q.pola) {
      const sisa = { 1: po[1], 2: po[2], 3: po[3] }, hari = new Set(), ambil = [];
      for (const b of [...L].sort((x, y) => y.L - x.L)) if (sisa[b.L] > 0 && !hari.has(b.d)) { sisa[b.L]--; hari.add(b.d); ambil.push(b); }
      const n = ambil.reduce((s, b) => s + b.L, 0); if (!baik || n > baik.n) baik = { n, ambil };
    }
    for (const b of L) (baik.ambil.includes(b) ? calon : lepas).push(b);
  }
  for (const b of calon.sort((x, y) => y.L - x.L)) {
    const q = P.R[b.r], w = P.W[q.g][b.d], h = P.hari[b.d]; let ok = w && b.a >= w.lo && b.a + b.L - 1 <= w.hi && bolehMulai(h, b.L, b.a);
    const kj = q.g + '|' + b.d, m = ((1 << b.L) - 1) << b.a;
    if (ok && (isiG.get(kj) || 0) & m) ok = false;
    if (ok && (jamG.get(kj) || 0) + b.L > w.cap) ok = false;
    if (!ok) { lepas.push(b); continue; }
    isiG.set(kj, (isiG.get(kj) || 0) | m); jamG.set(kj, (jamG.get(kj) || 0) + b.L); S[b.r].push([b.d, b.L, b.a]);
  }
  return { S, lepas };
}

export function keGrid(P, S) {
  const g = P.hari.map(h => Array.from({ length: h.jam }, () => Array(P.nk).fill('')));
  S.forEach((B, r) => { for (const [d, L, a] of B) if (a) for (let i = 0; i < L; i++) g[d][a - 1 + i][P.R[r].k] = P.R[r].t; });
  return g;
}

const beda = (P, q, d, L, a) => { let n = 0; for (let i = 0; i < L; i++) if (P.dasar[d][a - 1 + i][q.k] !== q.t) n++; return n; };
/** Biaya satu blok: hari cadangan, hari piket WK, dan perubahan dari jadwal semula. */
function biayaBlok(P, q, d, L, a) {
  const w = P.W[q.g][d], lunak = (BOBOT[w.st] || 0) * L;
  if (!P.dasar) return lunak;
  const n = a ? beda(P, q, d, L, a) * BOBOT.ubah : Math.max(0, L - q.asal[d]) * BOBOT.geser; return n ? n + lunak : 0;      // jamnya belum ditentukan: yang dihitung jam yang pindah hari
}
export function biaya(P, S) {
  const h = { kurang: 0, min: 0, cadangan: 0, wk: 0, pecah: 0, ubah: 0, total: 0 }, jam = new Map();
  S.forEach((B, r) => {
    const q = P.R[r]; let n = 0;
    for (const [d, L, a] of B) { n += L; const st = P.W[q.g][d].st, k = q.g * 5 + d; jam.set(k, (jam.get(k) || 0) + L); if (st === 'c') h.cadangan += L; if (st === 's') h.wk += L; if (P.dasar && a) h.ubah += beda(P, q, d, L, a); h.total += biayaBlok(P, q, d, L, a); }
    h.kurang += q.h - n;
    if (q.pola[1] && B.filter(b => b[1] === 1).length > q.pola[0][1]) { h.pecah++; h.total += biayaPecah(P, r); }
  });
  for (const [k, n] of jam) if (n < P.min[k / 5 | 0]) { h.min++; h.total += biayaMin(P, k / 5 | 0, k % 5); }
  h.total += h.kurang * BOBOT.kurang;
  return h;
}

/**
 * Bangun model untuk bagian jadwal yang dibebaskan.
 * bebas[r]: bit hari yang boleh disusun ulang untuk kebutuhan r. zHari: bit hari yang jamnya ditentukan (hari lain hanya dihitung jumlah jamnya).
 */
export function bangun(P, S, bebas, { keras = true, zHari = 31, duga = true, maks, turun = false } = {}) {
  const m = new Model(), { R, W, hari, nk } = P, ng = P.guru.length;
  const isiK = new Int32Array(nk * 5), isiG = new Int32Array(ng * 5), jamK = new Int32Array(nk * 5), jamG = new Int32Array(ng * 5);
  const ov = [], ok = []; let tetap = 0, kini = 0;
  const T = (v, k, h) => { ov.push(v); ok.push(k); if (h) kini += k; };
  S.forEach((B, r) => { const q = R[r]; for (const [d, L, a] of B) if (!(bebas[r] >> d & 1)) { const x = ((1 << L) - 1) << a; if (a) { isiK[q.k * 5 + d] |= x; isiG[q.g * 5 + d] |= x; } jamK[q.k * 5 + d] += L; jamG[q.g * 5 + d] += L; tetap += biayaBlok(P, q, d, L, a); } });
  const dugaan = new Set(), peta = [], slotK = new Map(), slotG = new Map(), jumK = new Map(), jumG = new Map();
  const masuk = (M, k, v, L) => { const x = M.get(k); if (x) { x[0].push(v); x[1].push(L); } else M.set(k, [[v], [L]]); };
  const masuk1 = (M, k, v) => { const x = M.get(k); if (x) x.push(v); else M.set(k, [v]); };
  for (let r = 0; r < R.length; r++) {
    if (!bebas[r]) continue;
    const q = R[r], n = { 1: [], 2: [], 3: [] }, tetapN = { 1: 0, 2: 0, 3: 0 }; let sudah = 0;
    for (const [d, L] of S[r]) if (!(bebas[r] >> d & 1)) { tetapN[L]++; sudah |= 1 << d; }
    for (let d = 0; d < 5; d++) {
      if (!(bebas[r] >> d & 1) || sudah >> d & 1) continue;
      const w = W[q.g][d]; if (!w) continue;
      const harian = [], ada = S[r].find(b => b[0] === d);
      for (const L of [1, 2, 3]) {
        if (!q.pola.some(po => po[L] > tetapN[L])) continue;
        const mulai = [];
        for (let a = w.lo; a + L - 1 <= w.hi; a++) { const x = ((1 << L) - 1) << a; if (bolehMulai(hari[d], L, a) && !(isiK[q.k * 5 + d] & x) && !(isiG[q.g * 5 + d] & x)) mulai.push(a); }
        if (!mulai.length) continue;
        for (const a of zHari >> d & 1 ? mulai : [0]) {
          const v = m.bool(); peta.push([v, r, d, L, a]); harian.push(v); n[L].push(v);
          masuk(jumK, q.k * 5 + d, v, L); masuk(jumG, q.g * 5 + d, v, L);
          if (a) for (let j = a; j < a + L; j++) { masuk1(slotK, (q.k * 5 + d) * 16 + j, v); masuk1(slotG, (q.g * 5 + d) * 16 + j, v); }
          const c = biayaBlok(P, q, d, L, a), h = ada && ada[1] === L && (ada[2] === a || !a) ? 1 : 0; if (c) T(v, c, h);
          if (duga) m.duga(v, h); if (h) dugaan.add(v);
        }
      }
      m.maks1(harian);
    }
    // pecahan jam: pola utama, atau pola cadangan dengan biaya
    const po = q.pola; let o = null;
    if (po[1] && po[1][1] > 0) { o = m.bool(); const h = S[r].filter(b => b[1] === 1).length > po[0][1] ? 1 : 0; T(o, biayaPecah(P, r), h); if (duga) m.duga(o, h); }
    for (const L of [1, 2, 3]) {
      const v = n[L].slice(), k = v.map(() => 1), butuh = po[0][L] - tetapN[L];
      if (o !== null && po[1][L] !== po[0][L]) { v.push(o); k.push(po[0][L] - po[1][L]); }
      if (v.length || butuh > 0) { if (!v.length) { if (keras) return null; continue; } m.lin(v, k, keras ? butuh : -BANYAK, butuh); }
    }
    if (!keras) { const v = [...n[1], ...n[2], ...n[3]], sisa = q.h - tetapN[1] - 2 * tetapN[2] - 3 * tetapN[3]; tetap += sisa * BOBOT.kurang; for (const L of [1, 2, 3]) n[L].forEach(x => T(x, -L * BOBOT.kurang, dugaan.has(x))); if (!v.length) continue; }
  }
  // kelas: tiap jam satu pelajaran
  for (let k = 0; k < nk; k++) for (let d = 0; d < 5; d++) {
    const kd = k * 5 + d, J = jumK.get(kd), sisa = hari[d].jam - jamK[kd]; if (!J && !(keras && P.penuh[k] && sisa > 0)) continue;
    if (!J) return null;
    m.lin(J[0], J[1], keras && P.penuh[k] ? sisa : 0, sisa);
    if (zHari >> d & 1) for (let j = 1; j <= hari[d].jam; j++) { if (isiK[kd] >> j & 1) continue; const v = slotK.get(kd * 16 + j); if (keras && P.penuh[k]) { if (!v) return null; m.tepat1(v); } else if (v) m.maks1(v); }
  }
  // guru: tidak bentrok, maksimal dan minimal jam sehari
  for (const v of slotG.values()) m.maks1(v);
  const aktif = P.hari.map(() => []);
  for (let g = 0; g < ng; g++) for (let d = 0; d < 5; d++) {
    const gd = g * 5 + d, J = jumG.get(gd), sudah = jamG[gd];
    if (!J) { if (sudah && sudah < P.min[g]) tetap += biayaMin(P, g, d); if (sudah) aktif[d].push([g, null]); continue; }
    if (sudah + J[1].reduce((a, b) => a + b, 0) > W[g][d].cap) m.lin(J[0], J[1], 0, W[g][d].cap - sudah);
    let b = null;
    if (!sudah && (P.min[g] > 1 || !(zHari >> d & 1))) { b = m.bool(); for (const v of J[0]) m.atau([b, m.bukan(v)]); m.atau([m.bukan(b), ...J[0]]); if (duga) m.duga(b, J[0].some(v => dugaan.has(v)) ? 1 : 0); }
    if (P.min[g] > 1 && sudah < P.min[g]) {
      let jamKini = sudah; J[0].forEach((v, i) => { if (dugaan.has(v)) jamKini += J[1][i]; });
      const e = m.bool(), h = jamKini && jamKini < P.min[g] ? 1 : 0; T(e, biayaMin(P, g, d), h);
      if (b !== null) m.lin([...J[0], b, e], [...J[1], -P.min[g], P.min[g] - 1], 0, BANYAK);
      else m.lin([...J[0], e], [...J[1], P.min[g] - 1], P.min[g] - sudah, BANYAK);
      if (duga) m.duga(e, h);
    }
    aktif[d].push([g, sudah ? null : b]);
  }
  // hari yang jamnya belum ditentukan: syarat supaya nanti pasti ada cukup guru di setiap rentang jam
  if (keras) for (let d = 0; d < 5; d++) if (!(zHari >> d & 1)) {
    const n = hari[d].jam, penuh = P.penuh.every(Boolean);
    if (penuh) for (let j = 1; j <= n; j++) {
      const v = []; let sudah = 0; for (const [g, b] of aktif[d]) { const w = W[g][d]; if (j >= w.lo && j <= w.hi) { if (b === null) sudah++; else v.push(b); } }
      m.lin(v, v.map(() => 1), nk - sudah, BANYAK);
    }
    if (penuh) for (const [x, y] of n > 6 ? [[7, 10], [5, 10], [9, 10], [7, 8], [1, 6], [1, 4]] : [[5, 6], [1, 4]]) {     // jumlah jam yang bisa disumbang guru di rentang x..y
      const v = [], k = []; let tetapJam = 0;
      for (const [g, b] of aktif[d]) {
        const w = W[g][d], t = Math.min(y, w.hi) - Math.max(x, w.lo) + 1, J = jumG.get(g * 5 + d), sudah = jamG[g * 5 + d]; if (t <= 0) continue;
        if (!J) { tetapJam += Math.min(t, sudah); continue; }
        if (t >= w.cap) { J[0].forEach((q, i) => { v.push(q); k.push(J[1][i]); }); tetapJam += sudah; continue; }
        const u = m.int(0, t); m.lin([u, ...J[0]], [1, ...J[1].map(q => -q)], -BANYAK, sudah); v.push(u); k.push(1);
      }
      m.lin(v, k, nk * (y - x + 1) - tetapJam, BANYAK);
    }
    for (let k = 0; k < nk; k++) {                         // tiap kelas: jam guru yang hanya boleh di awal hari tidak melebihi tempatnya
      for (const H of [4, 6, 8]) if (H < n) { const v = [], c = []; for (const [x, r, dd, L] of peta) if (dd === d && R[r].k === k && W[R[r].g][d].hi <= H) { v.push(x); c.push(L); } if (v.length > 1) m.lin(v, c, 0, H); }
    }
  }
  if (ov.length) m.minimalkan(ov, ok, turun ? kini - 1 : maks === undefined ? undefined : maks - tetap);
  else if (turun) return null;
  return { m, peta, tetap, kini: kini + tetap };
}
export function terapkan(P, S, bebas, M, nilai) {
  const N = S.map((B, r) => B.filter(b => !(bebas[r] >> b[0] & 1)));
  for (const [v, r, d, L, a] of M.peta) if (nilai[v]) N[r].push([d, L, a]);
  return N;
}

// ---------- langkah-langkah ----------
export const acak = benih => { let s = benih >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };

const semua = () => 31;
/** Tentukan jam untuk semua blok pada hari-hari di D (bit), beban tidak diubah. Mengembalikan {S, gagal: [hari]}. detik: lama mencari letak yang paling dekat dengan semula (mode ubah); 0 = cukup letak pertama yang ketemu. */
export function tempatkan(P, pecah, S, D, benih = 1, { boleh = semua, detik = 0 } = {}) {
  const gagal = [];
  for (let d = 0; d < 5; d++) if (D >> d & 1) {
    const be = S.map((B, r) => boleh(r) >> d & 1 && B.some(b => b[0] === d) ? 1 << d : 0), M = bangunHari(P, S, be, d), j = M ? pecah(M.m, detik ? { detik, benih, linier: 2 } : { detik: 6, benih, linier: 0, pertama: true }) : {};
    if (j.nilai) S = terapkan(P, S, be, M, j.nilai); else gagal.push(d);
  }
  return { S, gagal };
}
export const tanpaJam = (S, D) => S.map(B => B.map(b => D >> b[0] & 1 ? [b[0], b[1], 0] : b));

/** Langkah pertama menyusun dari nol: beban seminggu tiap guru di tiap kelas, jamnya belum ditentukan. */
export function bagiBeban(P, pecah, { benih = 1, detik = 30, linier = 0 } = {}) {
  const semua = P.R.map(() => 31), kosong = jadwalKosong(P), M = bangun(P, kosong, semua, { zHari: 0, duga: false }); if (!M) return { gagal: 'MUSTAHIL' };
  const j = pecah(M.m, { detik, benih, linier, pertama: true }); return j.nilai ? { S: terapkan(P, kosong, semua, M, j.nilai) } : { gagal: j.status };
}
/** Satu hari, dengan beban tiap guru di tiap kelas sudah tetap. Dalam mode ubah, letak jamnya dicari yang paling dekat dengan semula. */
export function bangunHari(P, S, be, d) {
  const M = new Model(), ov = [], ok = [], peta = [], sk = new Map(), sg = new Map(), isiK = new Int32Array(P.nk), isiG = new Int32Array(P.guru.length), masuk = (Q, k, v) => { const x = Q.get(k); if (x) x.push(v); else Q.set(k, [v]); };
  S.forEach((B, r) => { if (!be[r]) for (const [x, L, a] of B) if (x === d && a) { const m = ((1 << L) - 1) << a; isiK[P.R[r].k] |= m; isiG[P.R[r].g] |= m; } });      // yang jamnya tetap
  for (let r = 0; r < S.length; r++) {
    if (!be[r]) continue; const q = P.R[r], w = P.W[q.g][d], [, L] = S[r].find(b => b[0] === d), l = [], x = (1 << L) - 1;
    for (let a = w.lo; a + L - 1 <= w.hi; a++) if (bolehMulai(P.hari[d], L, a) && !((isiK[q.k] | isiG[q.g]) & x << a)) { const v = M.bool(); peta.push([v, r, d, L, a]); l.push(v); if (P.dasar) { const n = beda(P, q, d, L, a); M.duga(v, n ? 0 : 1); if (n) { ov.push(v); ok.push(n); } } for (let j = a; j < a + L; j++) { masuk(sk, q.k * 16 + j, v); masuk(sg, q.g * 16 + j, v); } }
    if (!l.length) return null; M.tepat1(l);
  }
  for (let k = 0; k < P.nk; k++) for (let j = 1; j <= P.hari[d].jam; j++) { if (isiK[k] >> j & 1) continue; const v = sk.get(k * 16 + j); if (P.penuh[k]) { if (!v) return null; M.tepat1(v); } else if (v) M.maks1(v); }
  for (const v of sg.values()) M.maks1(v);
  if (ov.length) M.minimalkan(ov, ok); return { m: M, peta, tetap: 0 };
}

/** Guru dan hari yang menimbulkan biaya. */
export function masalah(P, S) {
  const m = new Map(), tambah = (g, d, n) => m.set(g * 6 + d, (m.get(g * 6 + d) || 0) + n), jam = new Map();
  S.forEach((B, r) => { const q = P.R[r]; let n = 0; for (const [d, L, a] of B) { n += L; jam.set(q.g * 5 + d, (jam.get(q.g * 5 + d) || 0) + L); const c = biayaBlok(P, q, d, L, a); if (c) tambah(q.g, d, c); } if (n < q.h) tambah(q.g, 5, 1000); if (q.pola[1] && B.filter(b => b[1] === 1).length > q.pola[0][1]) { const c = biayaPecah(P, r); if (c) tambah(q.g, B[0]?.[0] ?? 0, c); } });
  for (const [k, n] of jam) if (n < P.min[k / 5 | 0] && biayaMin(P, k / 5 | 0, k % 5)) tambah(k / 5 | 0, k % 5, BOBOT.min);
  return [...m].map(([k, n]) => [k / 6 | 0, k % 6, n]);
}

const napas = () => new Promise(r => setTimeout(r));
const pilihAcak = (rnd, a, n) => { a = a.slice(); for (let i = 0; i < n && i < a.length; i++) { const j = i + Math.floor(rnd() * (a.length - i)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };

/** Hari yang bebannya belum bisa ditempatkan: ubah sedikit beban beberapa kelas sampai semua hari muat. Biaya dijaga di bawah maks. */
export function perbaikiHari(P, pecah, S, gagal, { rnd, maks, kali = 10, habis = () => false }) {
  const kelas = P.p.kelas.map((_, i) => i);
  for (let ke = 0; ke < kali && gagal.length && !habis(); ke++) {
    const d = gagal[Math.floor(rnd() * gagal.length)], K = new Set(pilihAcak(rnd, kelas, 12)), S0 = tanpaJam(S, 31);
    const be = P.R.map((q, i) => K.has(q.k) ? 31 : S[i].some(b => b[0] === d) ? 1 << d : 0), M = bangun(P, S0, be, { zHari: 1 << d, maks: maks(ke) });
    const j = M ? pecah(M.m, { detik: 4, benih: 1 + Math.floor(rnd() * 1e6), linier: 0, pertama: true }) : {}; if (!j.nilai) continue;
    const z = tempatkan(P, pecah, terapkan(P, S0, be, M, j.nilai), 31 & ~(1 << d)); if (z.gagal.length <= gagal.length) { S = z.S; gagal = z.gagal; }
  }
  return { S, gagal };
}

/**
 * Merapikan beban lalu menentukan jamnya, berulang-ulang: kurangi jam di hari cadangan, hari piket WK, dan pecahan 2+1+1.
 * lengkap = false: S baru berisi beban, belum ada jadwal jadi. saatBaik dipanggil tiap ada jadwal lengkap yang lebih baik.
 */
export async function rapikan(P, pecah, S, { benih = 1, detik = 60, lengkap = true, saatBaik = () => { }, ambil } = {}) {
  const rnd = acak(benih * 31 + 5), t0 = performance.now(), sisa = () => detik - (performance.now() - t0) / 1000; let C = lengkap ? biaya(P, S).total : Infinity, gagal = 0;
  while (sisa() > 1) {
    await napas(); const lain = ambil?.(); if (lain && lain.C < C) { S = lain.S; C = lain.C; gagal = 0; }
    const mentah = C > 500, kasar = mentah || gagal >= 8; if (kasar && !mentah) gagal = 0;      // sudah buntu: acak lebih luas
    const r = rapikanBeban(P, S, { benih: Math.floor(rnd() * 1e9), detik: Math.min(sisa(), kasar ? 4 + Math.min(gagal, 4) : 3), panas: kasar ? 6 : 1.5 + rnd() * 3, dingin: 0.5, lebih: kasar ? [10, 40] : [15, 40] });
    if (!r.S || r.biaya >= C) { gagal++; continue; }
    let q = tempatkan(P, pecah, r.S, 31); if (q.gagal.length) q = perbaikiHari(P, pecah, q.S, q.gagal, { rnd, maks: ke => mentah ? r.biaya + 40 + ke * 25 : C - 1, kali: mentah ? 14 : 5, habis: () => sisa() < 0 });
    if (q.gagal.length) { gagal++; continue; }
    const c = biaya(P, q.S).total; if (c < C) { S = q.S; C = c; gagal = 0; saatBaik(S, C); } else gagal++;
  }
  return C < Infinity ? S : null;
}

/** Perubahan besar: bagi ulang beban seminggu sedekat mungkin dengan semula, lalu tentukan jam tiap hari. Kalau tetap ada hari yang tidak muat, beberapa jamnya dilepas supaya dicarikan tempat oleh perbaiki. Hasil: {S}, {mustahil: true} kalau terbukti tidak ada jawabannya, atau {}. */
export function lewatBeban(P, pecah, S, { rnd, boleh = semua, detik = 60, sisa = () => detik } = {}) {
  const benih = 1 + Math.floor(rnd() * 1e6), hari = Math.min(10, Math.max(3, detik * 0.06)), be = P.R.map((_, r) => boleh(r)); let N = S, gagal = [];
  for (let ke = 0; ke < 6 && (!ke || gagal.length && sisa() > 6 * hari); ke++) {
    const M = bangun(P, N, be, { zHari: 0 }); if (!M) return { mustahil: true };
    for (const d of gagal) { const v = M.peta.filter(([, r, x, L]) => x === d && N[r].some(b => b[0] === d && b[1] === L)).map(x => x[0]); M.m.lin(v, v.map(() => 1), 0, v.length - 4); }      // hari itu harus berisi lain
    const j = pecah(M.m, { detik: ke ? 6 : Math.min(sisa(), 40, Math.max(12, detik * 0.2)), benih: benih + ke, linier: 2 }); if (!j.nilai) { if (N === S) return { mustahil: j.status === 'MUSTAHIL' }; continue; }
    N = terapkan(P, N, be, M, j.nilai); gagal = tempatkan(P, pecah, N, 31, benih, { boleh }).gagal;
  }
  ({ S: N, gagal } = tempatkan(P, pecah, N, 31, benih, { boleh, detik: hari }));
  for (const d of gagal) { const bd = N.map((B, r) => boleh(r) >> d & 1 && B.some(b => b[0] === d) ? 1 << d : 0), H = bangun(P, N, bd, { keras: false, zHari: 1 << d }), x = H ? pecah(H.m, { detik: hari, benih, linier: 1 }) : {}; N = x.nilai ? terapkan(P, N, bd, H, x.nilai) : N.map(B => B.filter(b => b[0] !== d || b[2])); }
  return { S: N };
}

/** Memperbaiki jadwal yang ada dengan perubahan sesedikit mungkin. P.dasar = jadwal semula. boleh(r): bit hari yang boleh digeser untuk kebutuhan r. jalur: nomor pekerja; yang ganjil langsung membagi ulang beban kalau yang harus dipindah banyak. */
export async function perbaiki(P, pecah, S0, { benih = 1, detik = 60, boleh = semua, saatBaik = () => { }, saatTahap = () => { }, saatMustahil = () => { }, ambil, jalur = 0 } = {}) {
  const rnd = acak(benih * 131 + 17), t0 = performance.now(), sisa = () => detik - (performance.now() - t0) / 1000, kelas = P.p.kelas.map((_, i) => i);
  let S = S0, C = biaya(P, S).total, macet = 0, awal = performance.now(), CB = C, SB = S, tahap = 1, ulang = 0, langkah = jalur, besar = biaya(P, S0).kurang >= (jalur % 2 ? 8 : 40) ? 1 : 0; const C0 = C;
  const catat = () => { if (C < CB) { CB = C; SB = S; saatBaik(S, C); } };
  while (sisa() > 0.5 && CB > 0) {
    await napas(); const lain = ambil?.(); if (lain && lain.C < CB) { SB = lain.S; CB = lain.C; if (tahap === 2) { S = SB; C = CB; macet = 0; } }
    if (CB < BOBOT.kurang) besar = 0;
    if (besar > 0 && besar < 4 && sisa() > 8) {              // geseran kecil tidak cukup
      saatTahap('Membagi ulang beban seminggu'); const { S: N, mustahil } = lewatBeban(P, pecah, S0, { rnd, boleh, detik, sisa }), c = N ? biaya(P, N).total : Infinity; besar = mustahil ? 9 : besar + 1; if (mustahil) saatMustahil(); saatTahap(mustahil ? 'Mencari yang paling mendekati' : 'Memperkecil geserannya');
      if (c < CB) { S = N; C = c; tahap = 2; macet = 0; catat(); } continue;
    }
    const M0 = masalah(P, S), kurang = M0.filter(m => m[1] === 5), lama = (performance.now() - awal) / 1000;
    // tahap 1: beberapa percobaan pendek dari jadwal semula, ambil yang terbaik; tahap 2: perkecil perubahan dari yang terbaik
    if (tahap === 1 && (kurang.length ? lama > 9 + ulang * 3 : macet >= 3 || lama > 14)) { ulang++; if (!besar && CB >= BOBOT.kurang * (ulang > 1 ? 1 : 6)) { besar = 1; continue; } if (sisa() < detik * 0.55) { tahap = 2; S = SB; C = CB; } else { S = S0; C = C0; } macet = 0; awal = performance.now(); continue; }
    if (tahap === 2 && macet >= 14) { if (kurang.length || rnd() < 0.5) { S = SB; C = CB; } else { S = S0; C = C0; tahap = 1; ulang = Math.max(ulang, 1); awal = performance.now(); } macet = 0; if (S === S0) continue; }
    if (!M0.length) break;
    const n = Math.min(P.nk, 5 + (macet >> 1)), [pusat] = (kurang.length ? kurang : M0)[Math.floor(rnd() * (kurang.length || M0.length))], K = new Set();
    for (const k of pilihAcak(rnd, P.R.map((q, r) => q.g === pusat && S[r].reduce((x, b) => x + b[1], 0) < q.h ? q.k : -1).filter(k => k >= 0), 3)) K.add(k);
    for (const k of pilihAcak(rnd, [...new Set(P.R.filter(q => q.g === pusat).map(q => q.k))], 30)) { if (K.size >= Math.max(3, n * 0.7)) break; K.add(k); }
    for (const k of pilihAcak(rnd, kelas, 30)) { if (K.size >= n) break; K.add(k); }
    const be = P.R.map((q, r) => K.has(q.k) ? boleh(r) : 0), M = bangun(P, S, be, { keras: false, turun: true });
    const j = M ? pecah(M.m, { detik: Math.min(sisa(), 1.5 + macet * 0.3), benih: 1 + Math.floor(rnd() * 1e6), linier: (langkah++ & 1) + 1, simetri: 0 }) : {};
    if (!j.nilai) { macet++; continue; }
    const N = terapkan(P, S, be, M, j.nilai), c = biaya(P, N).total; if (c < C) { S = N; C = c; macet = 0; catat(); } else macet++;
  }
  return SB;
}
