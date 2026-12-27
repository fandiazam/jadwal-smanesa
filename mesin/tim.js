// Mengatur beberapa pekerja: hasil terbaik dari satu pekerja dibagikan ke yang lain.
import { sumber } from './sumber.js?v=f0e087b3';

let modul = null;
export async function siapkanMesin() { return modul ??= sumber.wasm().then(b => WebAssembly.compile(b)).catch(g => { modul = null; throw g; }); }
export const jumlahInti = () => { const n = navigator.hardwareConcurrency || 2, hp = matchMedia('(pointer: coarse)').matches; return Math.max(1, Math.min(hp ? 2 : 4, n - 1)); };

export function susunTim({ p, mode, detik, hari, kelas, saatBaik, saatTahap, saatMustahil = () => { }, saatSelesai, saatGagal }) {
  const n = jumlahInti(), tim = []; let baik = null, hidup = n, usai = false;
  const tutup = sebab => { if (usai) return; usai = true; tim.forEach(w => w.terminate()); saatSelesai(baik, sebab); };
  const gugur = pesan => { if (usai || --hidup > 0) return; if (baik) return tutup('tuntas'); usai = true; tim.forEach(w => w.terminate()); saatGagal(pesan); };
  const nyala = async i => {
    const wasm = await siapkanMesin(), w = await sumber.pekerja(); if (usai) { w.terminate(); return; } tim.push(w);
    w.onmessage = ({ data }) => {
      if (usai) return;
      if (data.t === 'baik') { if (baik && data.C >= baik.C) return; baik = data; saatBaik(data); for (const q of tim) if (q !== w) q.postMessage({ t: 'baik', S: data.S, C: data.C }); }
      else if (data.t === 'tahap') { if (i === 0) saatTahap(data.teks); }
      else if (data.t === 'mustahil') saatMustahil();      // terbukti tidak ada jadwal yang memenuhi semuanya; yang paling mendekati tetap dicari
      else if (data.t === 'gagal') gugur(data.pesan);
      else if (data.t === 'selesai') { if (mode !== 'nol' && baik?.C === 0 || data.sebab === 'mustahil' || --hidup === 0) tutup(data.sebab); }
    };
    w.onerror = e => { e.preventDefault?.(); gugur(e.message || 'mesin penyusun tidak bisa dimuat'); };
    w.postMessage({ t: 'mulai', wasm, p, mode, benih: i + 1 + Math.floor(Math.random() * 1000) * 10, detik, hari, kelas, jalur: n > 1 ? i : 0 });
  };
  for (let i = 0; i < n; i++) nyala(i).catch(g => gugur(String(g?.message || g)));
  return { hentikan: () => tutup('dihentikan'), jumlah: n };
}
