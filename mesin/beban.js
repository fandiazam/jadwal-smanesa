// Perapian beban seminggu: menukar pelajaran antarhari di dalam satu kelas (simulated annealing).
// Jumlah jam tiap kelas per hari tidak pernah berubah; yang diperbaiki beban harian guru, hari cadangan, dan pecahan jam.
import { acak, biaya } from './susun.js?v=f0e087b3';

const BOBOT = { c: 6, s: 4 };

/** kunci: bit hari yang tidak boleh berubah. Mengembalikan beban terbaik yang memenuhi syarat keras, atau null. */
export function rapikanBeban(P, S, { benih = 1, detik = 3, kunci = 0, panas = 10, dingin = 0.5, saat, lebih = [10, 40], dalam = 6 } = {}) {
  let LEBIH = lebih[0], LIPUT = LEBIH * 1.3, AWAL = LIPUT, TAHAP = 5;
  const MIN = 30;
  const { R, W, hari, nk } = P, ng = P.guru.length, rnd = acak(benih * 7907 + 13);
  const bR = [], bL = [], bD = [], isi = Array.from({ length: nk * 5 }, () => []), pakai = new Int32Array(R.length);
  S.forEach((B, r) => { for (const [d, L] of B) { const i = bR.length; bR.push(r); bL.push(L); bD.push(d); isi[R[r].k * 5 + d].push(i); pakai[r] |= 1 << d; } });
  const isiG = Array.from({ length: P.guru.length * 5 }, () => []); bR.forEach((r, i) => isiG[R[r].g * 5 + bD[i]].push(i));
  const G = new Int32Array(R.map(q => q.g)), cap = new Int32Array(ng * 5).fill(-1), hi = new Int32Array(ng * 5), bob = new Float64Array(ng * 5), min = P.min;
  for (let g = 0; g < ng; g++) for (let d = 0; d < 5; d++) { const w = W[g][d]; if (w) { cap[g * 5 + d] = w.cap; hi[g * 5 + d] = w.hi; bob[g * 5 + d] = BOBOT[w.st] || 0; } }
  const jam = new Int32Array(ng * 5); for (let i = 0; i < bR.length; i++) jam[G[bR[i]] * 5 + bD[i]] += bL[i];
  // sumbangan guru pada rentang jam: [d][rentang]
  const rentang = hari.map(h => h.jam > 6 ? [[9, 10], [7, 10], [5, 10], [7, 8], [5, 6], [1, 4]] : [[5, 6], [1, 4]]);
  const tumpang = new Int32Array(ng * 5 * 6); for (let g = 0; g < ng; g++) for (let d = 0; d < 5; d++) { const w = W[g][d]; if (w) rentang[d].forEach(([x, y], i) => { tumpang[(g * 5 + d) * 6 + i] = Math.max(0, Math.min(y, w.hi) - Math.max(x, w.lo) + 1); }); }
  const liput = new Int32Array(30); for (let g = 0; g < ng; g++) for (let d = 0; d < 5; d++) for (let i = 0; i < 6; i++) liput[d * 6 + i] += Math.min(jam[g * 5 + d], tumpang[(g * 5 + d) * 6 + i]);
  const butuh = new Int32Array(30); hari.forEach((h, d) => rentang[d].forEach(([x, y], i) => { butuh[d * 6 + i] = P.penuh.every(Boolean) ? nk * (y - x + 1) : 0; }));
  const batasJam = [4, 6, 8], dini = new Int32Array(nk * 5 * 3);           // jam kelas yang diisi guru dengan batas jam akhir H
  const tambahDini = (k, d, g, L) => { const h = hi[g * 5 + d]; for (let i = 0; i < 3; i++) if (h <= batasJam[i]) dini[(k * 5 + d) * 3 + i] += L; };
  for (let i = 0; i < bR.length; i++) tambahDini(R[bR[i]].k, bD[i], G[bR[i]], bL[i]);
  const eG = (gd, n) => n === 0 ? 0 : (n > cap[gd] ? (n - cap[gd]) * LEBIH : 0) + (n < min[gd / 5 | 0] ? (min[gd / 5 | 0] - n) * TAHAP + 4 : 0) + bob[gd] * n;
  const eL = i => { const n = butuh[i] - liput[i]; return n > 0 ? n * LIPUT : 0; };
  const eD = (kd) => { let e = 0; const n = hari[kd % 5].jam; for (let i = 0; i < 3; i++) if (batasJam[i] < n && dini[kd * 3 + i] > batasJam[i]) e += (dini[kd * 3 + i] - batasJam[i]) * AWAL; return e; };
  const alt = r => R[r].pola[1] ? 1 : 0; let pecah = 0; const satu = new Int32Array(R.length); for (let i = 0; i < bR.length; i++) if (bL[i] === 1) satu[bR[i]]++;
  for (let r = 0; r < R.length; r++) if (alt(r) && satu[r] === 2) pecah++;
    const hitung = () => { let e = 0, l = pecah * 8; for (let i = 0; i < ng * 5; i++) { const n = jam[i]; if (n > 0) { if (n > cap[i]) e += (n - cap[i]) * LEBIH; if (n < min[i / 5 | 0]) l += MIN; l += bob[i] * n; } } for (let i = 0; i < 30; i++) e += eL(i); for (let i = 0; i < nk * 5; i++) e += eD(i); return [e, l]; };
  const energi = () => { let e = pecah * 8; for (let i = 0; i < ng * 5; i++) e += eG(i, jam[i]); for (let i = 0; i < 30; i++) e += eL(i); for (let i = 0; i < nk * 5; i++) e += eD(i); return e; };
  let E = energi();
  // perubahan jam guru; mengembalikan selisih energi dan langsung diterapkan
  const ubahG = (gd, n) => { const a = jam[gd], b = a + n; let e = eG(gd, b) - eG(gd, a); jam[gd] = b; const d = gd % 5; for (let i = 0; i < 6; i++) { const t = tumpang[gd * 6 + i]; if (!t) continue; const x = Math.min(a, t), y = Math.min(b, t); if (x !== y) { const j = d * 6 + i, s = eL(j); liput[j] += y - x; e += eL(j) - s; } } return e; };
  const pindah = (i, d) => {                              // pindahkan blok i ke hari d
    const r = bR[i], a = bD[i], L = bL[i], g = G[r], k = R[r].k; let e = ubahG(g * 5 + a, -L) + ubahG(g * 5 + d, L) - eD(k * 5 + a) - eD(k * 5 + d);
    tambahDini(k, a, g, -L); tambahDini(k, d, g, L); e += eD(k * 5 + a) + eD(k * 5 + d); pakai[r] ^= 1 << a | 1 << d; bD[i] = d;
    const A = isi[k * 5 + a], x = A.indexOf(i); A[x] = A[A.length - 1]; A.pop(); isi[k * 5 + d].push(i);
    const C = isiG[g * 5 + a], y = C.indexOf(i); C[y] = C[C.length - 1]; C.pop(); isiG[g * 5 + d].push(i); return e;
  };
  const boleh = (i, d) => { const r = bR[i]; return !(pakai[r] >> d & 1) && cap[G[r] * 5 + d] >= 0 && cap[G[r] * 5 + d] >= bL[i]; };
  const hariBebas = [0, 1, 2, 3, 4].filter(d => !(kunci >> d & 1)), nh = hariBebas.length;
  let baik = null, EB = Infinity, EC = Infinity; const simpan = () => { const N = R.map(() => []); for (let i = 0; i < bR.length; i++) N[bR[i]].push([bD[i], bL[i], 0]); return N; };
  const t0 = performance.now(), T = detik * 1000; let suhu = panas, n = 0, terima = 0; const A = new Int32Array(4), B = new Int32Array(4), RA = new Int32Array(32);
  while (true) {
    if ((n++ & 1023) === 0) { const f = (performance.now() - t0) / T; if (f >= 1) break; suhu = panas * Math.pow(dingin / panas, f); LEBIH = lebih[0] * Math.pow(lebih[1] / lebih[0], f); LIPUT = AWAL = LEBIH * 1.3; TAHAP = 5 + 5 * f; E = energi(); EC = Infinity; if (saat && (n & 0x3ffff) === 1) saat(f, E); }
    const k = rnd() * nk | 0, d1 = hariBebas[rnd() * nh | 0], d2 = hariBebas[rnd() * nh | 0]; if (d1 === d2) continue;
    const X = isi[k * 5 + d1], Y = isi[k * 5 + d2]; if (!X.length || !Y.length) continue;
    if (rnd() < 0.1) {                                     // ubah pecahan 2+2 <-> 2+1+1
      const i = X[rnd() * X.length | 0], r = bR[i]; if (!alt(r)) continue;
      let e, j, o; 
      if (bL[i] === 2 && satu[r] === 0) {                  // pecah: 1 jam tetap di d1, 1 jam ke d2; pelajaran 1 jam lain pindah dari d2 ke d1
        if (pakai[r] >> d2 & 1 || cap[G[r] * 5 + d2] < 1) continue; const C = Y.filter(z => bL[z] === 1 && boleh(z, d1)); if (!C.length) continue; j = C[rnd() * C.length | 0];
        const g = G[r]; const eb = E; e = 8; e += pindah(j, d1); bL[i] = 1; e += ubahG(g * 5 + d1, -1) + ubahG(g * 5 + d2, 1) - eD(k * 5 + d1) - eD(k * 5 + d2); tambahDini(k, d1, g, -1); tambahDini(k, d2, g, 1); e += eD(k * 5 + d1) + eD(k * 5 + d2);
        o = bR.length; bR.push(r); bL.push(1); bD.push(d2); isi[k * 5 + d2].push(o); isiG[g * 5 + d2].push(o); pakai[r] |= 1 << d2; satu[r] = 2; pecah++;
        if (e <= 0 || rnd() < Math.exp(-e / suhu)) { E = eb + e; terima++; }
        else { isi[k * 5 + d2].splice(isi[k * 5 + d2].indexOf(o), 1); isiG[g * 5 + d2].splice(isiG[g * 5 + d2].indexOf(o), 1); bR.pop(); bL.pop(); bD.pop(); pakai[r] ^= 1 << d2; satu[r] = 0; pecah--; bL[i] = 2; ubahG(g * 5 + d1, 1); ubahG(g * 5 + d2, -1); tambahDini(k, d1, g, 1); tambahDini(k, d2, g, -1); pindah(j, d2); }
      } else if (bL[i] === 1 && satu[r] === 2) {           // gabung: dua blok 1 jam jadi 2 jam di d1; pelajaran 1 jam lain pindah dari d1 ke d2
        o = Y.find(z => bR[z] === r && bL[z] === 1); if (o === undefined) continue; const C = X.filter(z => z !== i && bL[z] === 1 && boleh(z, d2)); if (!C.length || cap[G[r] * 5 + d1] < 2) continue; j = C[rnd() * C.length | 0];
        const g = G[r], eb = E; e = -8; e += pindah(j, d2); bL[i] = 2; e += ubahG(g * 5 + d1, 1) + ubahG(g * 5 + d2, -1) - eD(k * 5 + d1) - eD(k * 5 + d2); tambahDini(k, d1, g, 1); tambahDini(k, d2, g, -1); e += eD(k * 5 + d1) + eD(k * 5 + d2);
        if (e <= 0 || rnd() < Math.exp(-e / suhu)) {
          E = eb + e; terima++; satu[r] = 0; pecah--; pakai[r] ^= 1 << d2; isi[k * 5 + d2].splice(isi[k * 5 + d2].indexOf(o), 1); isiG[g * 5 + d2].splice(isiG[g * 5 + d2].indexOf(o), 1);
          const u = bR.length - 1; if (o !== u) { bR[o] = bR[u]; bL[o] = bL[u]; bD[o] = bD[u]; const Q = isi[R[bR[o]].k * 5 + bD[o]]; Q[Q.indexOf(u)] = o; const Q2 = isiG[G[bR[o]] * 5 + bD[o]]; Q2[Q2.indexOf(u)] = o; } bR.pop(); bL.pop(); bD.pop();
        } else { bL[i] = 1; ubahG(g * 5 + d1, -1); ubahG(g * 5 + d2, 1); tambahDini(k, d1, g, -1); tambahDini(k, d2, g, 1); pindah(j, d1); }
      }
    } else if (rnd() < 0.6) {                              // rantai tukar antara dua hari: A -> B -> C ..., berhenti begitu menguntungkan
      let i = X[rnd() * X.length | 0], e = 0, m = 0; const L = bL[i]; if (!boleh(i, d2)) continue;
      for (let z = 0; z < dalam; z++) {
        const kk = R[bR[i]].k, Q = isi[kk * 5 + d2]; let j = -1; for (let u = 0; u < 3; u++) { const q = Q[rnd() * Q.length | 0]; if (bL[q] === L && boleh(q, d1)) { j = q; break; } } if (j < 0) break;
        e += pindah(i, d2) + pindah(j, d1); RA[m++] = i; RA[m++] = j;
        if (e <= 0 || rnd() < Math.exp(-e / suhu)) { E += e; terima++; m = 0; break; }
        const V = isiG[G[bR[j]] * 5 + d1]; i = -1; for (let u = 0; u < 4; u++) { const q = V[rnd() * V.length | 0]; let pernah = false; for (let y = 0; y < m; y++) if (RA[y] === q || R[bR[RA[y]]].k === R[bR[q]].k) { pernah = true; break; } if (!pernah && bL[q] === L && boleh(q, d2)) { i = q; break; } } if (i < 0) break;
      }
      while (m > 0) { m -= 2; pindah(RA[m + 1], d2); pindah(RA[m], d1); }
    } else {                                               // tukar kelompok blok dengan jumlah jam sama
      let na = 1, nb = 1; const i = A[0] = X[rnd() * X.length | 0], j = B[0] = Y[rnd() * Y.length | 0]; if (bR[i] === bR[j] || !boleh(i, d2) || !boleh(j, d1)) continue;
      let sel = bL[i] - bL[j], ok = true;
      for (let u = 0; sel && u < 3; u++) { const Z = sel > 0 ? Y : X, q = Z[rnd() * Z.length | 0], ke = sel > 0 ? d1 : d2; if (bL[q] > Math.abs(sel) || !boleh(q, ke)) continue; const D = sel > 0 ? B : A, m = sel > 0 ? nb : na; let dup = false; for (let z = 0; z < m; z++) if (D[z] === q) dup = true; if (dup || m >= 3) continue; if (sel > 0) { B[nb++] = q; sel -= bL[q]; } else { A[na++] = q; sel += bL[q]; } }
      if (sel || !ok) continue;
      let e = 0; for (let z = 0; z < na; z++) e += pindah(A[z], d2); for (let z = 0; z < nb; z++) e += pindah(B[z], d1);
      if (e <= 0 || rnd() < Math.exp(-e / suhu)) { E += e; terima++; } else { for (let z = 0; z < na; z++) pindah(A[z], d1); for (let z = 0; z < nb; z++) pindah(B[z], d2); }
    }
    if (E < EB && E < EC) { EC = E; const [h, l] = hitung(); if (h === 0 && l < EB) { EB = l; baik = simpan(); EC = Infinity; } }
  }
  const [h, l] = hitung();
  return { S: baik, biaya: EB, langkah: n, terima, akhirKeras: h, akhirLunak: l };
}
