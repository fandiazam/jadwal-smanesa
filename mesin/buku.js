// Buku kerja Excel: membaca JAM, jadual, piket, dan judul; menulis kembali semua yang diubah di web.
import { HARI, SEKOLAH, PIKET_MAKS, kode, tingkat, rapi, orang, tebakSemester } from './inti.js?v=37b2fbbf';

/** Letak grid di sheet jadual: baris tiap jam, kolom tiap kelas, dan istirahat. */
export function letakJadual(x) {
  const s = x.no('jadual'), judul = [];
  for (let r = 0; r < 400; r++) if (/^JAM KE/i.test(x.teks(s, r, 0)) && /^X\s*-/i.test(x.teks(s, r, 1))) judul.push(r);
  if (judul.length < 5) throw new Error('Susunan sheet "jadual" tidak dikenali: baris "JAM KE" untuk lima hari tidak ditemukan.');
  const kolom = [], kelas = [];
  for (let c = 1; c < 80; c++) { const t = x.teks(s, judul[0], c).replace(/\s/g, '').toUpperCase(); if (!/^(X|XI|XII)-[A-Z0-9]+$/.test(t)) break; kolom.push(c); kelas.push(t); }
  const hari = judul.slice(0, 5).map((r0, d) => {
    const baris = [], jeda = {}; let awal = '', akhir = '';
    for (let r = r0 + 1, kosong = 0; r < r0 + 20 && kosong < 2; r++) {
      const a = x.nilai(s, r, 0), b = x.teks(s, r, 1), n = typeof a === 'number' ? a : /^\d+$/.test(String(a ?? '').trim()) ? +a : null;
      if (n >= 1 && /[A-Z]{4}/i.test(b)) { akhir = rapi(b); break; }             // kegiatan sekolah, bukan jam pelajaran
      if (n !== null && n >= 1 && n === baris.length + 1) { baris.push(r); kosong = 0; }
      else if (n === 0) awal = b.replace(/\s{2,}/g, '|').replace(/\s/g, '').replace(/\|/g, ' ');
      else if (/[A-Z]{3}/i.test(b) || /BREAK/i.test(String(a ?? ''))) { jeda[baris.length] = rapi(b) || 'ISTIRAHAT ' + (Object.keys(jeda).length + 1); kosong = 0; }
      else kosong++;
    }
    return { nama: HARI[d], baris, jam: baris.length, jeda, awal, akhir };
  });
  return { s, kolom, kelas, hari };
}

function cariTeks(x, s, pola, r2 = 400, c2 = 60) {
  for (let r = 0; r < r2; r++) for (let c = 0; c < c2; c++) if (pola.test(x.teks(s, r, c))) return [r, c];
  return null;
}
/** Sheet JAM: baris tiap kode guru dan kolom tiap kelas. */
function letakJam(x, kelas) {
  const s = x.no('JAM'), kepala = cariTeks(x, s, /^X\s*-\s*A$/i, 30);
  if (!kepala) throw new Error('Sheet "JAM" tidak dikenali: kolom kelas X-A tidak ditemukan.');
  const kolom = kelas.map(n => { for (let c = 0; c < 80; c++) if (x.teks(s, kepala[0], c).replace(/\s/g, '').toUpperCase() === n) return c; throw new Error(`Kelas ${n} ada di sheet jadual tetapi tidak ada di sheet JAM.`); });
  const baris = {}, jumlah = kolom[kolom.length - 1] + 1;
  for (let r = kepala[0] + 1; r < kepala[0] + 130; r++) { const k = kode(x.teks(s, r, 0)); if (/^\d+$/.test(k) && !baris[k]) baris[k] = r; }
  return { s, kepala: kepala[0], kolom, baris, jumlah: /^(jam|jml|jumlah)/i.test(x.teks(s, kepala[0], jumlah)) ? jumlah : -1 };
}
/** Tabel petugas piket di sheet jadual: sel kode guru dan WK tiap hari, urutannya sel pertama, sel terakhir, lalu sel tengah untuk petugas ketiga dan seterusnya. */
function letakPiket(x, s) {
  const pk = cariTeks(x, s, /^PETUGAS PIKET$/i); if (!pk) return null;
  let kolWk = 0, kolGuru = pk[1] + 1;
  for (let r = pk[0]; r < pk[0] + 4; r++) for (let c = pk[1]; c < pk[1] + 12; c++) { if (/^WK$/i.test(x.teks(s, r, c))) kolWk = c; if (/^GURU$/i.test(x.teks(s, r, c))) kolGuru = c; }
  const lebar = kolWk ? kolWk - kolGuru : 3, sel = HARI.map(() => null), tiga = c => [c, c + lebar - 1, ...Array.from({ length: Math.max(0, lebar - 2) }, (_, i) => c + 1 + i)];
  for (let r = pk[0]; r < pk[0] + 10; r++) { const d = HARI.findIndex(h => h.toUpperCase() === x.teks(s, r, pk[1]).toUpperCase()); if (d >= 0) sel[d] = { r, guru: tiga(kolGuru), wk: kolWk ? tiga(kolWk) : [], catatan: kolWk ? kolWk + lebar + 1 : 0 }; }
  return sel;
}
function letakMgmp(x, s) {
  const m = cariTeks(x, s, /^JADWAL MGMP$/i), sel = HARI.map(() => null); if (!m) return sel;
  for (let r = m[0]; r < m[0] + 9; r++) { const d = HARI.findIndex(h => h.toUpperCase() === x.teks(s, r, m[1]).toUpperCase()); if (d >= 0) sel[d] = [r, m[1] + 1]; }
  return sel;
}
const TAHUN = /(TAHUN\s+PELAJARAN\s*:?\s*)(\d{4}\s*\/\s*\d{4})/i, SEM = /\bSEMESTER\s+(GANJIL|GASAL|GENAP)\b/i, MULAI = /^(BERLAKU\s+MULAI(?:\s+TANGGAL)?\s*:?\s*)(.*)$/i;

/** Buku kerja -> data jadwal, tanpa aturan. */
export function bacaBuku(x) {
  x.perbaruiRumus();                                         // program selain Excel kadang menyimpan hasil rumus sebagai 0
  const L = letakJadual(x), s = L.s;
  const grid = L.hari.map(h => h.baris.map(r => L.kolom.map(c => { const v = x.nilai(s, r, c); return v === null || v instanceof Object ? '' : kode(v); })));
  const A = letakJam(x, L.kelas), guru = {}, beban = [];
  for (const [t, r] of Object.entries(A.baris)) {
    const nama = rapi(x.teks(A.s, r, 1)); if (!nama) continue;
    const tugas = rapi(x.teks(A.s, r, 2)), bk = /bimbingan/i.test(tugas); guru[t] = { nama, tugas, bk };
    A.kolom.forEach((c, k) => { const v = Number(x.teks(A.s, r, c)); if (!v) return; if (!bk) beban.push([t, k, v]); else if (tingkat(L.kelas[k]) === 'X') beban.push([t, k, 1]); });   // BK: sel JAM berisi jumlah siswa; jamnya 1 per kelas X
  }
  if (!beban.length) throw new Error('Sheet "JAM" tidak berisi pembagian jam mengajar.');
  const lp = letakPiket(x, s), piket = HARI.map((_, d) => { const q = lp?.[d], ambil = L => q ? [...new Set(L.flatMap(c => x.teks(s, q.r, c).split(/\D+/).filter(Boolean).map(kode)))].filter(t => guru[t]).slice(0, PIKET_MAKS) : []; return { guru: ambil(q?.guru || []), wk: ambil(q?.wk || []) }; });
  const mgmp = letakMgmp(x, s).map(q => q ? rapi(x.teks(s, ...q)) : '');
  let tahun = '', berlaku = '', judul = '';
  for (let r = 0; r < 8; r++) for (let c = 0; c < 6; c++) { const t = rapi(x.teks(s, r, c)); tahun ||= t.match(TAHUN)?.[2].replace(/\s/g, '') || ''; berlaku ||= t.match(MULAI)?.[2] || ''; judul ||= t.match(SEM)?.[1] || ''; }
  return { kelas: L.kelas, hari: L.hari.map(({ nama, jam, jeda, awal, akhir }) => ({ nama, jam, jeda, awal, akhir })), guru, beban, piket, mgmp, grid, sekolah: SEKOLAH, semester: tebakSemester(berlaku, judul), tahun, berlaku };
}

// ---------- menulis ----------
function tulisJudul(x, p) {
  let n = 0;
  x.lembar.forEach((l, s) => {
    if (!l.tampil) return;                                   // sheet tersembunyi menyalin judulnya lewat rumus, atau arsip lama
    for (let r = 0; r < 12; r++) for (let c = 0; c < 26; c++) {
      if (x.jenis(s, r, c) !== 'teks') continue; const lama = x.teks(s, r, c); let t = lama;
      if (p.semester && SEM.test(t)) t = t.replace(SEM, 'SEMESTER ' + p.semester.toUpperCase()).replace(/^SMA\s+NEG\S*\s+1\s+TRENGGALEK/i, p.sekolah.toUpperCase());
      if (p.tahun) t = t.replace(TAHUN, (_, a) => a + p.tahun);
      if (p.berlaku) t = t.replace(MULAI, (_, a) => (/\s$/.test(a) ? a : a + ' ') + p.berlaku);
      if (t !== lama) { x.tulisTeks(s, r, c, t); n++; }
    }
  });
  return n;
}
function tulisJam(x, p, asal) {
  const A = letakJam(x, p.kelas), mau = {}, X = k => tingkat(p.kelas[k]) === 'X'; let n = 0;
  for (const [t, k, h] of p.beban) (mau[t] ??= {})[k] = h;
  const siswa = {}; for (const [t, g] of Object.entries(asal.guru)) if (g.bk) A.kolom.forEach((c, k) => { const v = Number(x.teks(A.s, A.baris[t], c)); if (v) siswa[k] = v; });
  for (const t of Object.keys(asal.guru)) if (!p.guru[t]) { const r = A.baris[t]; for (const c of [1, 2, ...A.kolom, A.jumlah]) if (c > 0 && x.jenis(A.s, r, c) !== 'rumus') x.hapusIsi(A.s, r, c); n++; }     // kode yang dikosongkan
  for (const [t, g] of Object.entries(p.guru)) {
    const r = A.baris[t], q = asal.guru[t]; if (r === undefined) throw new Error(`Kode ${t} tidak punya baris di sheet JAM. Tambahkan dulu barisnya di Excel.`);
    if (g.nama !== q?.nama) { x.tulisTeks(A.s, r, 1, g.nama); n++; } if (g.tugas !== q?.tugas) { x.tulisTeks(A.s, r, 2, g.tugas); n++; }
    let ubah = false;
    A.kolom.forEach((c, k) => {
      const kini = Number(x.teks(A.s, r, c)) || 0; let v = mau[t]?.[k] || 0;
      if (g.bk) { if (X(k)) v = v ? kini || siswa[k] || 1 : 0; else if (q?.bk) return; }
      if (v === kini) return; ubah = true; n++; if (v) x.tulisAngka(A.s, r, c, v); else x.hapusIsi(A.s, r, c);
    });
    if (ubah && A.jumlah >= 0 && x.jenis(A.s, r, A.jumlah) !== 'rumus') x.tulisAngka(A.s, r, A.jumlah, A.kolom.reduce((m, c) => m + (Number(x.teks(A.s, r, c)) || 0), 0));
  }
  return n;
}
function tulisPiket(x, p, asal, s) {
  const L = letakPiket(x, s); let n = 0; if (!L) return 0;
  const angka = t => t.split(/\D+/).filter(Boolean).map(kode).join();
  const isi = (sh, r, c, T) => { if (angka(x.teks(sh, r, c)) === T.join()) return; if (T.length === 1) x.tulisAngka(sh, r, c, +T[0]); else if (T.length) x.tulisTeks(sh, r, c, T.join(', ')); else x.hapusIsi(sh, r, c); n++; };
  // petugas ke-1 dan ke-2 di sel pertama dan terakhir; sisanya di sel tengah, dipisah koma kalau lebih dari satu
  const bagi = (T, m) => Array.from({ length: m }, (_, i) => i < m - 1 || m < 3 ? T.slice(i, i + 1) : T.slice(i));
  L.forEach((q, d) => { if (!q) return; for (const j of ['guru', 'wk']) bagi(p.piket[d][j], q[j].length).forEach((T, i) => {
    isi(s, q.r, q[j][i], T); const t = T[0];
    if (j === 'guru' && t && t !== asal.piket[d][j][i] && x.jenis(s, q.r, q.catatan + i) === 'teks') x.tulisTeks(s, q.r, q.catatan + i, orang(p.guru[t].nama).split(' ')[0]);      // nama panggilan di samping tabel
  }); });
  // sel petugas ke-3 di sheet lain: di sebelah (atau di bawah) rumus petugas ke-1 dan ke-2, menunjuk sel tengah tabel piket
  const tengah = new Map(); L.forEach((q, d) => { if (q) for (const j of ['guru', 'wk']) if (q[j].length > 2) tengah.set(q.r * 256 + q[j][1], { satu: q[j][0], tengah: q[j][2], ada: p.piket[d][j].length > 2, r: q.r }); });
  x.lembar.forEach((l, sh) => {
    if (sh === s) return; const pasang = [];
    for (const k of x.sel[sh].keys()) { const r = k >> 8, c = k & 255, a = x.rujukan(sh, r, c), m = a && a.sh === s && tengah.get(a.r * 256 + a.c); if (!m) continue; const cocok = (R, C) => { const b = R >= 0 && C >= 0 && x.rujukan(sh, R, C); return b && b.sh === s && b.r === m.r && b.c === m.satu; }; if (cocok(r, c - 1)) pasang.push([r, c, r, c + 1, m]); else if (cocok(r - 1, c)) pasang.push([r, c, r + 1, c, m]); }
    for (const [r, c, R, C, m] of pasang) { const kini = x.rujukan(sh, R, C), punya = kini && kini.sh === s && kini.c === m.tengah; if (m.ada && (punya || ['kosong', 'tidak ada'].includes(x.jenis(sh, R, C)))) { if (!punya && x.salinRujukan(sh, r, c, R, C, { kolom: m.tengah })) n++; } else if (!m.ada && punya) { x.hapusIsi(sh, R, C); n++; } }
  });
  // baris piket di bawah jadwal kelas yang diketik (bukan rumus) disamakan dengan tabel piket
  x.lembar.forEach((l, sh) => {
    if (!/^KLS /i.test(l.nama)) return; const ada = { guru: [], wk: [] };
    for (let r = 0; r < 120; r++) for (let c = 0; c < 26; c++) { const t = x.teks(sh, r, c); if (/^PIKET GURU/i.test(t)) ada.guru.push([r, c]); else if (/^PIKET WAKASEK/i.test(t)) ada.wk.push([r, c]); }
    for (const j of ['guru', 'wk']) ada[j].slice(0, 5).forEach(([r, c], d) => { const sel = []; for (let q = c + 1; q < c + 12; q++) if (x.jenis(sh, r, q) === 'angka') sel.push(q); if (sel.length === 2 || sel.length === 3 && sel[2] === sel[1] + 1) bagi(p.piket[d][j], 3).forEach((T, i) => { const q = i < 2 ? sel[i] : sel[1] + 1; if (i < 2 || T.length || angka(x.teks(sh, r, q))) isi(sh, r, q, T); }); });
  });
  // sheet PIKET: nama lewat rumus yang menunjuk baris guru di KODE GURU; baris ke-3 dan ke-4 dibuat dengan format baris di atasnya
  const sp = x.urut.PIKET, kg = x.urut['KODE GURU']; if (sp === undefined || kg === undefined) return n;
  const baris = {}; for (let r = 0; r < 140; r++) { const k = kode(x.teks(kg, r, 0)); if (/^\d+$/.test(k) && !baris[k]) baris[k] = r; }
  for (let r = 0; r < 40; r++) for (let c = 0; c < 14; c++) {
    const d = HARI.findIndex(h => h.toUpperCase() === x.teks(sp, r, c).toUpperCase()); if (d < 0) continue;
    const kolom = []; let no = -1; for (let q = c; q < c + 4; q++) { const t = x.teks(sp, r + 1, q); if (/^PIKET GURU$/i.test(t)) kolom.push([q, 'guru']); else if (/^PIKET WK$/i.test(t)) kolom.push([q, 'wk']); else if (/^NO$/i.test(t)) no = q; }
    const banyak = Math.max(...kolom.map(([, j]) => p.piket[d][j].length), 2);
    for (let i = 2; i < PIKET_MAKS; i++) {                  // baris tambahan: nomor, garis, dan tinggi
      const R = r + 2 + i, perlu = i < banyak; if (!perlu && (no < 0 || !x.teks(sp, R, no))) continue;
      if (perlu) { for (const q of [no, ...kolom.map(k => k[0])]) if (q >= 0) x.samakanFormat(sp, R, q, r + 3, q); x.samakanTinggi(sp, R, r + 3); }
      if (no >= 0) { if (perlu && +x.teks(sp, R, no) !== i + 1) { x.tulisAngka(sp, R, no, i + 1); n++; } else if (!perlu) { x.hapusIsi(sp, R, no); n++; } }
    }
    for (const [q, j] of kolom) {
      const mau = p.piket[d][j].map(t => p.guru[t].nama), kini = Array.from({ length: PIKET_MAKS }, (_, i) => x.teks(sp, r + 2 + i, q)).filter(Boolean); if (mau.length === kini.length && mau.every(m => kini.includes(m))) continue;      // urutannya boleh lain
      for (let i = 0; i < PIKET_MAKS; i++) {
        const t = p.piket[d][j][i], R = r + 2 + i;
        if (!t) { if (!['kosong', 'tidak ada'].includes(x.jenis(sp, R, q))) { x.hapusIsi(sp, R, q); n++; } continue; } n++;
        if (baris[t] !== undefined && (x.arahkan(sp, R, q, baris[t]) || i > 0 && x.salinRujukan(sp, R - 1, q, R, q, { baris: baris[t] }))) continue;
        if (x.teks(sp, R, q) !== p.guru[t].nama) x.tulisTeks(sp, R, q, p.guru[t].nama);
      }
    }
  }
  return n;
}
function tulisMgmp(x, p, s) { let n = 0; letakMgmp(x, s).forEach((q, d) => { if (q && rapi(x.teks(s, ...q)) !== p.mgmp[d]) { if (p.mgmp[d]) x.tulisTeks(s, ...q, p.mgmp[d]); else x.hapusIsi(s, ...q); n++; } }); return n; }

/** Tulis semua data ke buku kerja (hanya sel yang berbeda), lalu perbarui nilai rumus. */
export function tulisBuku(x, p) {
  const asal = bacaBuku(x), L = letakJadual(x); let ubah = 0;
  if (L.kelas.join() !== p.kelas.join() || L.hari.some((h, d) => h.jam !== p.hari[d].jam)) throw new Error('Susunan kelas atau jam di file ini berbeda dengan jadwal yang sedang dibuka.');
  const judul = tulisJudul(x, p), jam = tulisJam(x, p, asal), mgmp = tulisMgmp(x, p, L.s), piket = tulisPiket(x, p, asal, L.s);
  L.hari.forEach((h, d) => h.baris.forEach((r, j) => L.kolom.forEach((c, k) => {
    const v = p.grid[d][j][k], kini = x.teks(L.s, r, c); if (v ? kode(kini) === v : !kode(kini)) return;
    if (v) x.tulisTeks(L.s, r, c, v); else x.hapusIsi(L.s, r, c); ubah++;
  })));
  return { ubah, judul, jam, mgmp, piket, rumus: x.perbaruiRumus() };
}
