// Aturan pribadi: isian hari, jam tiap hari, batas sehari, dan pecahan jam. Dipakai di lembar guru dan di lembar "Aturan pribadi".
import * as I from '../mesin/inti.js?v=37b2fbbf';
import { $, e, ik, ribu, K, P, HARI, dua, pendek, jamGuru, namaMapel, kosong, ubah, beri } from './dasar.js?v=37b2fbbf';

const pilih = (w, kini, isi, label) => `<select class="pilih" data-w="${w}" aria-label="${e(label)}">${isi.map(([v, s]) => `<option value="${v}"${String(v) === String(kini) ? ' selected' : ''}>${e(s)}</option>`).join('')}</select>`;
const sampai = n => Array.from({ length: n }, (_, i) => [i + 1, i + 1]);
/** Pilihan pecahan pelajaran 4 jam, dipakai juga di menu Susun untuk semua guru. */
export const EMPAT = [[0, '2+2, kalau terpaksa 2+1+1'], [1, 'Harus 2+2']];

/** Aturan pribadi guru t dalam satu kalimat pendek, atau kosong. */
export function ketAturan(t, p = P()) {
  const q = p.aturan.guru[t]; if (!I.pribadi(q)) return ''; const E = I.efektif(p, t), h = [...q.hari].flatMap((c, d) => c === 't' ? [`tidak ${HARI[d]}`] : c === 'c' ? [`${HARI[d]} hanya cadangan`] : c === 'y' ? [`${HARI[d]} boleh`] : []);
  return [...h, q.dari || q.sampai ? `jam ${E.dari}–${E.sampai}` : '', ...Object.entries(q.jam || {}).map(([d, L]) => `${HARI[d]} jam ${L[0]}–${L[1]}`), q.maks ? `paling banyak ${q.maks} jam sehari` : '', q.tiga === 5 ? '5 jam jadi 3+2' : q.tiga === 3 ? '3 jam berjajar' : q.tiga === 0 ? 'jamnya tidak berjajar tiga' : '', q.utuh === 1 ? '4 jam harus 2+2' : q.utuh === 0 ? '4 jam boleh 2+1+1' : ''].filter(Boolean).join(', ');
}
/** Peringatan kalau jam guru t di data p tidak muat di hari dan jam yang dibolehkan. */
export function takMuat(p, t) { const s = I.pracek(p).mati.find(x => x.t === t); return s ? `<p class="soal buruk">${e(s.teks.replace(/^\S+ .*? butuh /, 'Butuh '))} Longgarkan hari, jam, atau batas seharinya.</p>` : ''; }
/** Isian untuk guru t di data p (data rancangan, belum tentu tersimpan). */
export function formWaktu(p, t) {
  const E = I.efektif(p, t), n = Math.max(...p.hari.map(h => h.jam)), wkHari = HARI.filter((_, d) => p.piket[d].wk.includes(t) && !p.piket[d].guru.includes(t));
  const ket = [HARI.some((_, d) => E.hari[d] === 'c' && !p.piket[d].wk.includes(t) && !p.piket[d].guru.includes(t)) ? 'Cadangan berarti hanya jam 1–\u20604, itu pun kalau terpaksa.' : '', wkHari.length ? `${wkHari.join(' dan ')} piket WK, jadi mengajar paling banyak sebagian hari.` : ''].filter(Boolean);
  const baris = HARI.map((h, d) => {
    if (p.piket[d].guru.includes(t)) return `<div><b>${h}</b><em>Guru piket, tidak mengajar</em></div>`;
    const wk = p.piket[d].wk.includes(t), s = wk && E.hari[d] !== 'y' ? 't' : E.hari[d], [lo, hi] = E.jam[d], m = p.hari[d].jam;
    return `<div><b>${h}</b>${pilih(`${d},s`, s, wk ? [['y', 'Sebagian'], ['t', 'Tidak mengajar']] : [['y', 'Boleh'], ['c', 'Cadangan'], ['t', 'Tidak mengajar']], `${h}, boleh mengajar`)}${s === 'y' ? `${pilih(`${d},0`, lo, sampai(m), `${h}, dari jam`)}<span>–</span>${pilih(`${d},1`, Math.min(hi, m), sampai(m), `${h}, sampai jam`)}` : ''}</div>`;
  }).join('');
  return `<div class="waktu"><div class="semua"><b>Semua hari, jam</b>${pilih('semua,0', E.dari, sampai(n), 'Semua hari, dari jam')}<span>–</span>${pilih('semua,1', E.sampai, sampai(n), 'Semua hari, sampai jam')}</div>${baris}</div>${ket.length ? `<p class="redup">${ket.join(' ')}</p>` : ''}
  <div class="tiga" style="margin-top:16px"><label class="isian">Paling banyak sehari${pilih('maks', E.maks, sampai(n).slice(2).map(([v]) => [v, `${v} jam`]), 'Paling banyak sehari')}</label><label class="isian">Pecahan jam${pilih('tiga', E.tiga, [[0, 'Biasa'], [3, '3 jam berjajar'], [5, '5 jam jadi 3+2']], 'Pecahan jam')}</label>${p.beban.some(b => b[0] === t && b[2] === 4) ? `<label class="isian penuh">Pelajaran 4 jam${pilih('utuh', E.utuh, EMPAT, 'Pelajaran 4 jam')}</label>` : ''}</div>`;
}
/** Terapkan satu isian (atribut data-w) ke aturan pribadi a. Yang sama dengan aturan mapelnya tidak disimpan, supaya ikut kalau aturan mapel berubah. */
export function aturWaktu(p, t, a, el) {
  const q = structuredClone(p); q.aturan.guru[t] = I.polos(); const B = I.efektif(q, t), [x, y] = el.dataset.w.split(','), v = y === 's' ? el.value : +el.value; a = structuredClone(a);
  if (x === 'maks') { if (v === p.aturan.maks) delete a.maks; else a.maks = v; }
  else if (x === 'tiga') a.tiga = v === B.tiga ? null : v;
  else if (x === 'utuh') { if (v === B.utuh) delete a.utuh; else a.utuh = v; }
  else if (x === 'semua') { const L = [a.dari || B.dari, a.sampai || B.sampai]; L[+y] = v; if (L[0] > L[1]) L[1 - y] = v; a.dari = L[0] === B.dari ? null : L[0]; a.sampai = L[1] === B.sampai ? null : L[1]; delete a.jam; }
  else if (y === 's') { a.hari = a.hari.slice(0, x) + (v === B.hari[x] ? '.' : v) + a.hari.slice(+x + 1); if (v !== 'y' && a.jam) delete a.jam[x]; }
  else { const umum = [a.dari || B.dari, a.sampai || B.sampai], n = p.hari[x].jam, L = [...(a.jam?.[x] || [umum[0], Math.min(umum[1], n)])]; L[+y] = v; if (L[0] > L[1]) L[1 - y] = v; a.jam = { ...a.jam }; if (L[0] === umum[0] && L[1] === Math.min(umum[1], n)) delete a.jam[x]; else a.jam[x] = L; }
  if (a.jam && !Object.keys(a.jam).length) delete a.jam; return a;
}

// ---------- lembar aturan pribadi ----------
let Q = null;
export function bukaAturan(t = '') { Q = { t, a: structuredClone(P().aturan.guru[t] || I.polos()) }; tampil(); }
export const drafAturan = () => Q;
export function pulihAturan(q) { Q = q; tampil(); }
function tampil() {
  const p = P(), L = Object.keys(p.guru).filter(jamGuru).sort(I.urutKode);
  $('#dlg').innerHTML = `<form method="dialog" id="f-aturan"><div class="pala dua"><h2 id="dlg-judul">Aturan pribadi</h2><button class="tutup" type="button" data-aksi="tutup-dlg" aria-label="Tutup">${ik('tutup')}</button></div>
  <label class="isian">Guru<select id="ap-guru"><option value="">Pilih guru</option>${L.map(t => `<option value="${e(t)}"${t === Q.t ? ' selected' : ''}>${e(dua(t))} ${e(pendek(t))}${I.pribadi(p.aturan.guru[t]) ? ' (ada aturan)' : ''}</option>`).join('')}</select></label><div id="ap-isi"></div>
  <div class="kaki"><button class="tb polos" type="button" data-aksi="tutup-dlg">Batal</button><button class="tb" type="submit" id="ap-simpan">Simpan</button></div></form>`;
  isi(); const D = $('#dlg'); if (!D.open) D.showModal(); D.scrollTop = 0;
}
function rancang() { const p = structuredClone(P()); p.aturan.guru[Q.t] = structuredClone(Q.a); return p; }
function isi() {
  $('#ap-simpan').disabled = !Q.t; if (!Q.t) { $('#ap-isi').innerHTML = '<p class="redup">Pilih gurunya, lalu atur hari dan jamnya.</p>'; return; }
  const p = rancang(), t = Q.t, dm = I.hariMgmp(p, t), M = namaMapel(I.mapelGuru(p.guru[t].tugas)), s = ketAturan(t, p);
  $('#ap-isi').innerHTML = `<p style="margin-bottom:18px">${e(M || p.guru[t].tugas)}, ${jamGuru(t)} jam seminggu${dm >= 0 ? `, MGMP hari ${HARI[dm]}` : ''}. <span class="redup">${s ? `Aturan pribadinya: ${e(s)}.` : 'Belum ada aturan pribadi, jadi mengikuti aturan mapelnya.'}</span></p>${formWaktu(p, t)}${takMuat(p, t)}${s ? '<button class="taut" type="button" data-aksi="aturan-hapus" style="margin-top:8px">Hapus aturan pribadinya</button>' : ''}`;
}
export function isiAturan(el) { if (el.id === 'ap-guru') { Q.t = el.value; Q.a = structuredClone(P().aturan.guru[Q.t] || I.polos()); isi(); } else if (el.dataset.w) { Q.a = aturWaktu(rancang(), Q.t, Q.a, el); const w = el.dataset.w; isi(); $(`#ap-isi [data-w="${w}"]`)?.focus({ preventScroll: true }); } }
export function hapusAturan() { Q.a = I.polos(); isi(); }
function pasang(t, a) {
  ubah(p => { p.aturan.guru[t] = structuredClone(a); }); const s = ketAturan(t), n = kosong() ? 0 : K.cek.salah, m = I.pracek(P()).mati.find(x => x.t === t);
  beri(`${dua(t)} ${pendek(t)}${s ? `: ${s}` : ' mengikuti aturan mapelnya'}.${m ? ` ${m.teks} Longgarkan dulu aturannya.` : n ? ` Ada ${ribu(n)} pelanggaran, perbaiki lewat menu Susun.` : ''}`, 9000);
}
export function simpanAturan() { if (!Q.t) return false; pasang(Q.t, Q.a); $('#dlg').close(); return true; }
/** Dari catatan "dipecah 2+1+1": pelajaran 4 jam guru t langsung dijadikan harus 2+2. */
export function harusUtuh(t) { pasang(t, { ...(P().aturan.guru[t] || I.polos()), utuh: 1 }); }
