// Inti data: aturan tiap mapel dan tiap guru, pemeriksa jadwal, dan nama mapel.
// Dipakai bersama oleh halaman, penyusun otomatis, dan pengujian.

export const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];
export const kode = v => { const s = String(v ?? '').trim(); return /^\d+(\.0+)?$/.test(s) ? String(parseInt(s, 10)) : s === '-' ? '' : s; };
export const dua = k => k.length === 1 ? '0' + k : k;
export const tingkat = nama => nama.split('-')[0];
export const SEKOLAH = 'SMA Negeri 1 Trenggalek';
export const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const rapi = s => String(s).replace(/\s+/g, ' ').trim();
/** Petugas piket paling banyak per hari, untuk guru dan untuk WK masing-masing: sebanyak baris di sheet PIKET. */
export const PIKET_MAKS = 4;
const urutKode = (a, b) => (+a || 999) - (+b || 999) || (a < b ? -1 : 1);

// ---------- aturan ----------
// Aturan berlapis: aturan mapel (hari MGMP, jam yang boleh, jam berjajar) berlaku untuk semua guru mapel itu, lalu aturan pribadi menimpanya.
// Karena itu guru pengganti otomatis mendapat aturan mapelnya, dan aturan pribadi ikut orangnya walau kodenya berganti.
// hari (pribadi): lima huruf Senin..Jumat -> . ikut mapel, y boleh, c cadangan (hanya jam 1-4 dan hanya kalau terpaksa), t tidak boleh
// tiga: 0 pecahan biasa, 3 pelajaran 3 jam berjajar tiga, 5 hanya pelajaran 5 jam yang jadi 3+2
// utuh: 1 pelajaran 4 jam harus 2+2, 0 boleh 2+1+1 kalau terpaksa. aturan.utuh berlaku untuk semua guru, yang pribadi menimpanya
// dari, sampai (pribadi): jam yang boleh di semua hari; jam: {hari: [dari, sampai]} untuk hari tertentu saja; maks: jam terbanyak sehari untuk guru ini

export const STATUS = { y: 'Boleh', c: 'Cadangan jam 1–4', s: 'Tidak penuh', t: 'Tidak boleh' };
/** Nama orang tanpa gelar, untuk mencocokkan guru antarfile. */
export const orang = nama => rapi(rapi(nama).split(',')[0].toLowerCase().replace(/(^|\s)(drs?|dra|ir|prof|hj?)\.(?=\s)/g, ' ').replace(/\ss\.\s*(pd|si|kom|ag|t|e|h|hum|s)\S*.*$/, '').replace(/[^a-z' ]/g, ' '));
export const tebakSemester = (berlaku, judul = '') => { const b = BULAN.findIndex(n => berlaku.toLowerCase().includes(n.toLowerCase())); return b >= 0 ? b < 6 ? 'Genap' : 'Ganjil' : /genap/i.test(judul) ? 'Genap' : 'Ganjil'; };

const GRUP = { 'MAT L': 'MAT', 'ING L': 'ING', KKA: 'TIK' };
export const grup = m => GRUP[m] || m;
/** Mapel utama (yang ditulis pertama) menentukan hari MGMP dan aturan mapelnya. */
export const mapelUtama = tugas => grup(mapelGuru(tugas)[0] || '');
export const ATURAN_MAPEL = { PAI: { tiga: 3 }, PJOK: { sampai: 6, tiga: 3, libur: true }, MAT: { sampai: 8 }, TIK: { tiga: 5 } };      // libur: hari MGMP sama sekali tidak mengajar
const KHUSUS = { 'masruchan mahpur': { hari: 't.tt.' }, 'ika pratiwi': { hari: 'tt...' }, 'ika nurani handayani putri': { hari: '...t.' }, 'gigih widy merbawani': { hari: '....y', sampai: 8 }, 'eny tri hidayati': { hari: '.y...', dari: 7 }, 'yayuk farida kusumadewi': { tiga: 5 } };
export const polos = () => ({ hari: '.....', dari: null, sampai: null, tiga: null });
export const pribadi = q => !!q && (q.hari !== '.....' || q.dari != null || q.sampai != null || q.tiga != null || q.maks != null || q.utuh != null || Object.keys(q.jam || {}).length > 0);

/** Teks tabel MGMP ("MAT, SEJ, SOS") -> daftar mapel; yang tidak dikenal tetap disimpan apa adanya. */
export const bacaMgmp = teks => rapi(teks).split(/\s*[,;/]\s*/).filter(Boolean).map(q => { const u = q.toUpperCase(); return MAPEL[u] || u === 'PKWU' ? u : grup(CIRI.find(([, r]) => r.test(q.toLowerCase()))?.[0] || u); });
export const tulisMgmp = L => L.join(', ');
/** Hari MGMP guru t (0-4), atau -1. */
export const hariMgmp = (p, t) => { const m = mapelUtama(p.guru[t]?.tugas); return m ? p.aturan.mgmp.findIndex(L => L.includes(m)) : -1; };

/** Aturan awal: aturan mapel dari tabel MGMP, ditambah aturan pribadi yang ditulis Bu Farida. */
export function aturanAwal(p) {
  const mgmp = p.mgmp.map(bacaMgmp); if (!mgmp.some(L => L.includes('JERMAN'))) mgmp[2].push('JERMAN');       // Bahasa Jerman ikut hari Rabu
  const guru = {}; for (const [t, g] of Object.entries(p.guru)) guru[t] = { ...polos(), ...(KHUSUS[orang(g.nama)] || {}) };
  return { v: 2, maks: 9, min: 4, minTiga: 3, mgmp, mapel: structuredClone(ATURAN_MAPEL), guru };
}

/** Aturan yang benar-benar berlaku untuk guru t. jam: [dari, sampai] tiap hari. */
export function efektif(p, t) {
  const q = p.aturan.guru[t] || {}, m = p.aturan.mapel[mapelUtama(p.guru[t]?.tugas)] || {}, dm = hariMgmp(p, t), own = q.hari || '.....';
  const dari = q.dari || m.dari || 1, sampai = q.sampai || m.sampai || 10;
  return { hari: HARI.map((_, d) => own[d] !== '.' ? own[d] : d === dm ? m.libur ? 't' : 'c' : 'y').join(''), dari, sampai, jam: HARI.map((_, d) => q.jam?.[d] || [dari, sampai]), tiga: q.tiga ?? m.tiga ?? 0, utuh: q.utuh ?? p.aturan.utuh ?? 0, maks: q.maks || p.aturan.maks };
}

/**
 * Pasangkan aturan lama ke daftar guru di file baru. Aturan pribadi mengikuti orangnya, bukan nomor kodenya.
 * ganti: apa yang berubah dibanding data sebelumnya, untuk diperlihatkan.
 */
export function pasangAturan(lama, p) {
  const aturan = { ...structuredClone(lama.aturan), guru: {} }, ganti = { baru: [], pindah: [], pergi: [], mapel: [] }, dari = new Map(Object.entries(lama.guru).map(([t, g]) => [orang(g.nama), t])), aktif = q => { const s = new Set(q.beban.map(b => b[0])); return t => s.has(t); }, dulu = aktif(lama), kini = aktif(p), pakai = new Set();
  const mirip = (a, b) => { const A = orang(a).split(' '), B = orang(b).split(' '), n = A.filter(w => w.length > 2 && B.includes(w)).length; return n >= 1 && n * 2 >= Math.min(A.length, B.length); };
  for (const [t, g] of Object.entries(p.guru)) {
    let s = dari.get(orang(g.nama)); if (s === undefined && lama.guru[t] && mirip(lama.guru[t].nama, g.nama)) s = t;      // ejaan atau gelar dibetulkan
    aturan.guru[t] = s === undefined ? { ...polos(), ...(KHUSUS[orang(g.nama)] || {}) } : structuredClone(lama.aturan.guru[s] || polos()); if (s !== undefined) pakai.add(s);
    if (!kini(t)) continue;
    if (s === undefined) ganti.baru.push({ t, nama: g.nama, dulu: lama.guru[t]?.nama || '' }); else if (s !== t) ganti.pindah.push({ t, dari: s, nama: g.nama });
    if (s !== undefined && mapelUtama(lama.guru[s].tugas) !== mapelUtama(g.tugas)) ganti.mapel.push({ t, nama: g.nama, dulu: lama.guru[s].tugas, tugas: g.tugas });
  }
  for (const [s, g] of Object.entries(lama.guru)) if (dulu(s) && !pakai.has(s)) ganti.pergi.push({ t: s, nama: g.nama });
  const jerman = lama.aturan.mgmp.findIndex(L => L.includes('JERMAN')), tabel = p.mgmp.map(bacaMgmp); if (tabel.some(L => L.length)) { aturan.mgmp = tabel; if (jerman >= 0 && !tabel.some(L => L.includes('JERMAN'))) tabel[jerman].push('JERMAN'); }
  return { aturan, ganti };
}

/** Data simpanan versi pertama (aturan per kode) -> versi sekarang. */
export function naikkan(p) {
  p.sekolah ||= SEKOLAH; p.semester ||= tebakSemester(p.berlaku || ''); if (p.aturan.v === 2) return p;
  const lama = p.aturan; p.aturan = { ...aturanAwal(p), maks: lama.maks, min: lama.min, minTiga: lama.minTiga };
  const aktif = new Set(p.beban.map(b => b[0])); for (const [t, q] of Object.entries(lama.guru)) { if (!p.guru[t] || !aktif.has(t)) continue; const b = p.aturan.guru[t]; p.aturan.guru[t] = polos(); const m = efektif(p, t); p.aturan.guru[t] = b; const h = q.hari.replace(/s/g, 'y'), baru = { hari: [...h].map((c, d) => c === m.hari[d] ? '.' : c).join(''), dari: q.dari === m.dari ? null : q.dari, sampai: q.sampai === m.sampai ? null : q.sampai, tiga: q.tiga === m.tiga ? null : q.tiga }; p.aturan.guru[t] = baru; }
  return p;
}

/** Jam yang boleh untuk guru t di hari d: {lo, hi, cap, st} atau null. */
export function batas(p, t, d, q = efektif(p, t)) {
  const n = p.hari[d].jam; let st = q.hari[d];
  if (st === 't' || p.piket[d].guru.includes(t)) return null;
  if (p.piket[d].wk.includes(t)) { if (st === 'c') return null; st = 's'; }
  const [lo, akhir] = q.jam[d], hi = Math.min(akhir, n, st === 'c' ? 4 : 99);
  if (lo > hi) return null;
  return { lo, hi, cap: Math.min(q.maks, hi - lo + 1, st === 's' ? (n > 6 ? 6 : 4) : 99), st };
}
export const minHari = (p, t, q = efektif(p, t)) => p.guru[t]?.bk ? 1 : Math.min(q.maks, q.tiga ? p.aturan.minTiga : p.aturan.min);

/** Pecahan jam seminggu: daftar {1:n,2:n,3:n,biaya}. */
export function pola(p, t, h, { tiga, utuh } = efektif(p, t)) {
  if (tiga === 3 && h === 6) return [{ 1: 0, 2: 0, 3: 2, biaya: 0 }];
  if (tiga && h % 2 && h >= tiga) return [{ 1: 0, 2: (h - 3) / 2, 3: 1, biaya: 0 }];
  const n = h >> 1, r = h & 1;
  return h === 4 && !utuh ? [{ 1: 0, 2: 2, 3: 0, biaya: 0 }, { 1: 2, 2: 1, 3: 0, biaya: 8 }] : [{ 1: r, 2: n, 3: 0, biaya: 0 }];
}
/** Blok 2 jam tidak boleh terpotong istirahat; blok 3 jam boleh. */
export const bolehMulai = (h, L, a) => a + L - 1 <= h.jam && !(L === 2 && h.jeda[a]);
/** Paling banyak berapa pasang 2 jam yang muat di hari itu, menurut batas b dari batas(). */
const muatPasang = (h, b) => { let n = 0; for (let a = b.lo; a < b.hi;) if (bolehMulai(h, 2, a)) { n++; a += 2; } else a++; return Math.min(n, b.cap >> 1); };

// ---------- pemeriksa ----------

/** Rangkaian jam dengan kode yang sama: [{t,k,d,a,L}] */
export function rangkaian(p, grid) {
  const hasil = [];
  p.hari.forEach((h, d) => p.kelas.forEach((_, k) => {
    for (let a = 0; a < h.jam;) { const t = grid[d][a][k]; let b = a; while (b + 1 < h.jam && grid[d][b + 1][k] === t) b++; if (t) hasil.push({ t, k, d, a: a + 1, L: b - a + 1 }); a = b + 1; }
  }));
  return hasil;
}

/** Periksa jadwal terhadap semua aturan. Tidak memakai kode penyusun. */
export function periksa(p, grid) {
  const nama = t => p.guru[t]?.nama.split(',')[0] ?? 'kode tidak dikenal', kl = k => p.kelas[k], hr = d => HARI[d];
  const G = {}, tambah = (no, sel, teks, t) => (G[no] ??= []).push({ sel, teks, t });
  const harian = {}, blok = {}, ada = {}, perlu = {}, E = {}, ef = t => E[t] ??= efektif(p, t);
  for (const [t, k, h] of p.beban) perlu[t + '|' + k] = h;
  let kosong = 0, terisi = 0;
  p.hari.forEach((h, d) => {
    for (let j = 0; j < h.jam; j++) {
      const baris = {};
      p.kelas.forEach((_, k) => {
        const t = grid[d][j][k];
        if (!t) { kosong++; return; }
        terisi++;
        (baris[t] ??= []).push(k); ((harian[t] ??= {})[d] ??= []).push([j + 1, k]); ada[t + '|' + k] = (ada[t + '|' + k] || 0) + 1;
      });
      for (const [t, ks] of Object.entries(baris)) if (ks.length > 1) tambah('bentrok', ks.map(k => [d, j + 1, k]), `${dua(t)} ${nama(t)} di ${ks.map(kl).join(' dan ')}, ${hr(d)} jam ${j + 1}`, t);
    }
  });
  for (const b of rangkaian(p, grid)) (blok[b.t + '|' + b.k] ??= []).push(b);
  for (const c of new Set([...Object.keys(perlu), ...Object.keys(ada)])) {
    const [t, k] = c.split('|'), a = ada[c] || 0, n = perlu[c] || 0;
    if (a !== n) tambah('jam', (blok[c] || []).flatMap(b => Array.from({ length: b.L }, (_, i) => [b.d, b.a + i, +k])), `${dua(t)} ${nama(t)} di ${kl(k)}: terpasang ${a} jam, seharusnya ${n} jam`, t);
  }
  for (const [c, B] of Object.entries(blok)) {
    const [t, k] = c.split('|'), q = ef(t), sel = b => Array.from({ length: b.L }, (_, i) => [b.d, b.a + i, +k]);
    const perHari = {}; B.forEach(b => (perHari[b.d] ??= []).push(b));
    for (const [d, L] of Object.entries(perHari)) if (L.length > 1) tambah('ulang', L.flatMap(sel), `${dua(t)} ${nama(t)} masuk ${kl(k)} ${L.length} kali, ${hr(d)}`, t);
    for (const b of B) {
      if (b.L > (q.tiga ? 3 : 2)) tambah('panjang', sel(b), `${dua(t)} ${nama(t)} ${b.L} jam berturut di ${kl(k)}, ${hr(b.d)}`, t);
      if (b.L === 2 && p.hari[b.d].jeda[b.a]) tambah('potong', sel(b), `${dua(t)} ${nama(t)} di ${kl(k)}, ${hr(b.d)} jam ${b.a}–${b.a + 1}`, t);
    }
    const n = perlu[c];
    if (n && ada[c] === n) {
      const punya = B.map(b => b.L).sort().reverse().join('+'), P = pola(p, t, n, q), tulis = q => [3, 2, 1].flatMap(L => Array(q[L]).fill(L)).join('+');
      if (punya !== tulis(P[0])) {
        const lain = P.slice(1).some(q => tulis(q) === punya);
        tambah(lain ? 'pecah' : 'pola', B.flatMap(sel), `${dua(t)} ${nama(t)} di ${kl(k)}: ${n} jam dipecah ${punya}, seharusnya ${tulis(P[0])}`, t);
      }
    }
  }
  for (const [t, H] of Object.entries(harian)) for (const [d, L] of Object.entries(H)) {
    const n = L.length, sel = L.map(([j, k]) => [+d, j, k]), siapa = `${dua(t)} ${nama(t)}`, q = ef(t), jj = L.map(x => x[0]).sort((a, b) => a - b), rent = jj[0] === jj[n - 1] ? `jam ${jj[0]}` : `jam ${jj[0]}–${jj[n - 1]}`;
    if (!p.guru[t]) { tambah('jam', sel, `Kode ${t} tidak ada di daftar guru`, t); continue; }
    if (n > q.maks) tambah('maks', sel, `${siapa} ${n} jam, ${hr(d)}, bolehnya ${q.maks} jam`, t);
    if (n < minHari(p, t, q)) tambah('min', sel, `${siapa} ${n} jam, ${hr(d)}`, t);
    if (p.piket[d].guru.includes(t)) { tambah('piket', sel, `${siapa} mengajar ${n} jam, ${hr(d)}`, t); continue; }
    const [lo, hi] = q.jam[d], luar = sel.filter(([, j]) => j < lo || j > hi);
    if (luar.length) tambah('jamke', luar, `${siapa} ${hr(d)} jam ${[...new Set(luar.map(x => x[1]))].join(', ')}, bolehnya jam ${lo}–${hi}`, t);
    const st = q.hari[d], wk = p.piket[d].wk.includes(t);
    if (st === 't') tambah('hari', sel, `${siapa} mengajar ${n} jam, ${hr(d)}`, t);
    else if (st === 'c') { const lewat = sel.filter(x => x[1] > 4); if (lewat.length || wk) tambah('hari', lewat.length ? lewat : sel, `${siapa} ${hr(d)} ${rent}, padahal hari MGMP`, t); else tambah('cadangan', sel, `${siapa} ${n} jam di hari MGMP, ${hr(d)} ${rent}`, t); }
    else if (wk) { const maks = p.hari[d].jam > 6 ? 6 : 4; if (n > maks) tambah('hari', sel, `${siapa} mengajar ${n} jam di hari piket WK, ${hr(d)} (maksimal ${maks})`, t); else tambah('wk', sel, `${siapa} ${n} jam di hari piket WK, ${hr(d)} ${rent}`, t); }
  }
  if (kosong) {                                            // kelas yang jamnya di JAM memang kurang boleh punya jam kosong sebanyak itu
    const wajar = p.kelas.map(() => p.hari.reduce((n, h) => n + h.jam, 0)), sel = p.kelas.map(() => []); for (const [, k, h] of p.beban) wajar[k] -= h;
    p.hari.forEach((h, d) => { for (let j = 0; j < h.jam; j++) p.kelas.forEach((_, k) => { if (!grid[d][j][k]) sel[k].push([d, j + 1, k]); }); });
    sel.forEach((L, k) => { if (L.length > wajar[k]) for (const s of L) tambah('kosong', [s], `${kl(k)}, ${hr(s[0])} jam ${s[1]}`); });
  }
  const daftar = ATURAN.map(([id, judul, jenis]) => ({ id, judul, jenis, kasus: G[id] || [] }));
  return { daftar, salah: daftar.filter(x => x.jenis === 'wajib').reduce((n, x) => n + x.kasus.length, 0), catatan: daftar.filter(x => x.jenis === 'catatan').reduce((n, x) => n + x.kasus.length, 0), terisi, kosong };
}
export const ATURAN = [
  ['bentrok', 'Satu guru tidak di dua kelas pada jam yang sama', 'wajib'],
  ['jam', 'Jam tiap guru di tiap kelas sesuai pembagian', 'wajib'],
  ['kosong', 'Semua jam pelajaran terisi', 'wajib'],
  ['ulang', 'Guru masuk kelas yang sama paling banyak sekali sehari', 'wajib'],
  ['panjang', 'Paling lama 2 jam berturut di satu kelas (3 jam untuk kode khusus)', 'wajib'],
  ['potong', 'Pelajaran 2 jam tidak terpotong istirahat', 'wajib'],
  ['pola', 'Pecahan jam seminggu sesuai (3, 3+2, 2+2, 2+2+1)', 'wajib'],
  ['maks', 'Tidak melebihi jam maksimal sehari', 'wajib'],
  ['piket', 'Guru piket tidak mengajar di hari piketnya', 'wajib'],
  ['hari', 'Tidak mengajar di hari yang dilarang', 'wajib'],
  ['jamke', 'Hanya mengajar di jam yang dibolehkan', 'wajib'],
  ['min', 'Kurang dari jam minimal sehari', 'catatan'],
  ['cadangan', 'Terpaksa mengajar di hari MGMP (jam 1–4)', 'catatan'],
  ['wk', 'Petugas piket WK mengajar sebagian hari', 'catatan'],
  ['pecah', 'Pelajaran 4 jam dipecah 2+1+1', 'catatan'],
];

/** Sebelum menyusun: mati = pasti tidak bisa dipenuhi, kosong = kelas yang jamnya kurang. Tiap butir {teks, t?, k?}. */
export function pracek(p) {
  const kosong = [], mati = [], perGuru = {}, perKelas = p.kelas.map(() => 0), slot = p.hari.reduce((n, h) => n + h.jam, 0), E = {};
  for (const [t, k, h] of p.beban) { perGuru[t] = (perGuru[t] || 0) + h; perKelas[k] += h; }
  perKelas.forEach((n, k) => { if (n > slot) mati.push({ k, teks: `Kelas ${p.kelas[k]} mendapat ${n} jam, padahal seminggu hanya ${slot} jam. Kurangi ${n - slot} jam.` }); else if (n < slot) kosong.push({ k, teks: `Kelas ${p.kelas[k]} baru mendapat ${n} dari ${slot} jam, jadi ${slot - n} jam akan kosong.` }); });
  const semua = Object.keys(perGuru).sort(urutKode); for (const t of semua) E[t] = p.hari.map((_, d) => batas(p, t, d));
  for (const t of semua) { const m = E[t].reduce((n, b) => n + (b?.cap || 0), 0); if (m < perGuru[t]) mati.push({ t, teks: `${dua(t)} ${p.guru[t].nama.split(',')[0]} butuh ${perGuru[t]} jam, tetapi hari dan jam yang dibolehkan hanya muat ${m} jam.` });
    else {
      const butuh = p.beban.reduce((n, [x, , h]) => x === t ? n + Math.min(...pola(p, t, h).map(q => q[2])) : n, 0), muat = E[t].reduce((n, b, d) => n + (b ? muatPasang(p.hari[d], b) : 0), 0);
      if (muat < butuh) mati.push({ t, teks: `${dua(t)} ${p.guru[t].nama.split(',')[0]} butuh ${butuh} kali masuk 2 jam berurutan, tetapi hari dan jam yang dibolehkan hanya muat ${muat} kali.` });
    }
  }
  p.hari.forEach((h, d) => { const kurang = []; let min = 99; for (let j = 1; j <= h.jam; j++) { const n = semua.filter(t => { const b = E[t][d]; return b && j >= b.lo && j <= b.hi; }).length; if (n < p.kelas.length) { kurang.push(j); min = Math.min(min, n); } } if (kurang.length && perKelas.every(n => n >= slot)) mati.push({ teks: `${HARI[d]} jam ${kurang.join(', ')} hanya punya ${min} guru yang boleh mengajar, padahal ada ${p.kelas.length} kelas.` }); });
  return { mati, kosong };
}

/** Sel yang berbeda antara dua jadwal. */
export function beda(p, a, b) {
  const hasil = [];
  p.hari.forEach((h, d) => { for (let j = 0; j < h.jam; j++) p.kelas.forEach((_, k) => { if ((a[d][j][k] || '') !== (b[d][j][k] || '')) hasil.push([d, j + 1, k, a[d][j][k], b[d][j][k]]); }); });
  return hasil;
}
export const salin = grid => grid.map(h => h.map(j => j.slice()));
export const kosongkan = p => p.hari.map(h => Array.from({ length: h.jam }, () => p.kelas.map(() => '')));
export { urutKode };

// ---------- mata pelajaran ----------
export const MAPEL = { PAI: 'Pendidikan Agama Islam', PANC: 'Pendidikan Pancasila', INDO: 'Bahasa Indonesia', 'MAT L': 'Matematika Lanjut', MAT: 'Matematika', 'ING L': 'Bahasa Inggris Lanjut', ING: 'Bahasa Inggris', PJOK: 'PJOK', SENI: 'Seni Budaya', JAWA: 'Bahasa Jawa', SEJ: 'Sejarah', FIS: 'Fisika', BIO: 'Biologi', KIM: 'Kimia', KKA: 'Koding dan Kecerdasan Artifisial', TIK: 'Informatika', EKO: 'Ekonomi', SOS: 'Sosiologi', GEO: 'Geografi', JERMAN: 'Bahasa Jerman', BK: 'Bimbingan Konseling' };
const CIRI = [['PAI', /agama islam/], ['PANC', /pancasila/], ['INDO', /indonesia/], ['MAT L', /matematika lanjut/], ['MAT', /matematika/], ['ING L', /ing\w* lanjut/], ['ING', /\bing(gris)?\b/], ['PJOK', /jasmani|olahraga/], ['SENI', /seni/], ['JAWA', /jawa/], ['SEJ', /sejarah/], ['FIS', /fisika/], ['BIO', /biologi/], ['KIM', /kimia/], ['KKA', /koding|artifisial/], ['TIK', /informatika/], ['EKO', /ekonomi/], ['SOS', /sosiologi/], ['GEO', /geografi/], ['JERMAN', /jerman/], ['BK', /bimbingan/]];
export const mapelGuru = tugas => { const h = []; for (const s of String(tugas).toLowerCase().split(/\s*[-–]\s*/)) { const c = CIRI.find(([, r]) => r.test(s)); if (c && !h.includes(c[0])) h.push(c[0]); } return h; };

/** Mapel tiap guru di tiap kelas. Guru dengan beberapa mapel ditentukan dari guru lain di kelas itu dan jumlah jamnya; kalau tetap tidak pasti, semua kemungkinan ditulis. */
export function mapelKelas(p) {
  const calon = {}, perKelas = p.kelas.map(() => []), lazim = {};
  for (const [t, k, h] of p.beban) { const m = mapelGuru(p.guru[t]?.tugas); calon[t + '|' + k] = m; perKelas[k].push([t, h]); if (m.length === 1) (lazim[m[0] + tingkat(p.kelas[k])] ??= new Set()).add(h); }
  const biasa = (m, tk, h) => { const a = lazim[m + tk] || lazim[m + 'XII'] || lazim[m + 'XI'] || lazim[m + 'X']; return a ? a.has(h) : null; };
  for (let ulang = 0; ulang < 4; ulang++) perKelas.forEach((L, k) => {
    const tk = tingkat(p.kelas[k]);
    for (const [t, h] of L) {
      const c = calon[t + '|' + k]; if (c.length < 2) continue;
      const pasti = new Set(L.filter(([u]) => u !== t && calon[u + '|' + k].length === 1).map(([u]) => calon[u + '|' + k][0]));
      let s = c.filter(m => !pasti.has(m)); if (!s.length) s = c;
      if (s.length > 1) { const cocok = s.filter(m => biasa(m, tk, h) !== false); if (cocok.length) s = cocok; }
      if (ulang === 3 && s.length > 1) for (const wajib of ['MAT', 'ING']) if (s.includes(wajib) && s.includes(wajib + ' L')) s = [wajib];     // tiap kelas pasti mendapat mapel wajibnya
      calon[t + '|' + k] = s; if (s.length === 1) (lazim[s[0] + tk] ??= new Set()).add(h);
    }
  });
  return calon;
}
