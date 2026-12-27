// Pekerja latar: menjalankan penyusun supaya halaman tetap lancar. Beberapa pekerja berjalan bersamaan dengan benih berbeda.
import buat from './cpsat.js?v=37b2fbbf';
import { pemecah } from './cp.js?v=37b2fbbf';
import { siapkan, dariGrid, keGrid, bagiBeban, rapikan, perbaiki, biaya } from './susun.js?v=37b2fbbf';

let terbaik = null, P = null;
const kirim = (t, isi) => postMessage({ t, ...isi });

async function kerja({ wasm, p, mode, benih, detik, hari = 31, kelas = null, jalur = 0 }) {
  const mod = await buat({ instantiateWasm: (impor, siap) => { WebAssembly.instantiate(wasm, impor).then(i => siap(i.instance || i)); return {}; }, print: () => { }, printErr: () => { } });
  const pecah = pemecah(mod), ambil = () => { const x = terbaik; terbaik = null; return x; };
  const lapor = (S, C) => kirim('baik', { S, C, rinci: biaya(P, S), grid: keGrid(P, S) });
  if (mode === 'nol') {
    P = siapkan(p); kirim('tahap', { teks: 'Membagi beban seminggu' }); let h;
    for (let ke = 0; ke < 6; ke++) { h = bagiBeban(P, pecah, { benih: benih + ke * 17, detik: ke ? 30 : 12, linier: ke & 1 ? 2 : 0 }); if (h.S || h.gagal === 'MUSTAHIL') break; }
    if (!h.S) { kirim('selesai', { sebab: h.gagal === 'MUSTAHIL' ? 'mustahil' : 'belum' }); return; }
    kirim('tahap', { teks: 'Menentukan jam tiap hari' });
    const S = await rapikan(P, pecah, h.S, { benih, detik, lengkap: false, ambil, saatBaik: (S, C) => { lapor(S, C); kirim('tahap', { teks: 'Merapikan jadwal' }); } });
    kirim('selesai', { sebab: S ? 'tuntas' : 'belum' });
  } else {
    P = siapkan(p, p.grid); const { S } = dariGrid(P, p.grid), C = biaya(P, S).total;
    lapor(S, C); kirim('tahap', { teks: C ? 'Mencari geseran paling sedikit' : 'Memeriksa' });
    if (C) await perbaiki(P, pecah, S, { benih, detik, jalur, saatBaik: lapor, saatTahap: teks => kirim('tahap', { teks }), saatMustahil: () => kirim('mustahil'), ambil, boleh: r => kelas && !kelas.includes(P.R[r].k) ? 0 : hari });
    kirim('selesai', { sebab: 'tuntas' });
  }
}
onmessage = e => {
  if (e.data.t === 'mulai') kerja(e.data).catch(g => kirim('gagal', { pesan: String(g && g.message || g) }));
  else if (e.data.t === 'baik') terbaik = e.data;
};
