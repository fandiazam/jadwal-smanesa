// Lembar semester: Ganjil/Genap, tahun pelajaran, dan tanggal mulai. Tampil di kepala halaman dan ditulis ke judul Excel.
import * as I from '../mesin/inti.js?v=f0e087b3';
import { $, $$, e, ik, P, ubah, beri, teksSemester } from './dasar.js?v=f0e087b3';

const keTanggal = s => { const m = /^(\d{1,2})\s+([a-z]+)\s+(\d{4})$/i.exec(I.rapi(s || '')), b = m ? I.BULAN.findIndex(x => x.toLowerCase() === m[2].toLowerCase()) : -1; return b < 0 ? '' : `${m[3]}-${String(b + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`; };
const keTeks = s => { const [y, b, h] = (s || '').split('-').map(Number); return y && b && h ? `${h} ${I.BULAN[b - 1]} ${y}` : ''; };
let S = null;
/** Peringatan kalau tanggal mulai tidak cocok dengan semester dan tahunnya, atau teks kosong. */
export function cekTanggal({ semester, tahun, berlaku }) {
  const t = keTanggal(berlaku), [a, b] = (tahun.match(/\d{4}/g) || []).map(Number); if (!t || !a) return '';
  return I.tebakSemester(berlaku) !== semester || +t.slice(0, 4) !== (semester === 'Ganjil' ? a : b) ? `Semester ${semester} ${tahun} biasanya mulai ${semester === 'Ganjil' ? `Juli ${a}` : `Januari ${b}`}. Periksa lagi tanggalnya.` : '';
}

export function bukaSemester(draf) {
  const p = P(), y = new Date().getFullYear(), L = new Set([p.tahun]); for (let i = y - 2; i < y + 5; i++) L.add(`${i}/${i + 1}`); S = draf || { semester: p.semester, tahun: p.tahun, mulai: keTanggal(p.berlaku), asli: p.berlaku };
  $('#dlg').innerHTML = `<form method="dialog" id="f-semester"><div class="pala dua"><h2 id="dlg-judul">Ubah semester</h2><button class="tutup" type="button" data-aksi="tutup-dlg" aria-label="Tutup">${ik('tutup')}</button></div>
  <div class="pil" role="group" aria-label="Semester">${['Ganjil', 'Genap'].map(s => `<button type="button" data-semester="${s}">Semester ${s}</button>`).join('')}</div>
  <label class="isian">Tahun pelajaran<select id="s-tahun">${[...L].filter(Boolean).sort().map(t => `<option${t === S.tahun ? ' selected' : ''}>${e(t)}</option>`).join('')}</select></label>
  <label class="isian">Berlaku mulai tanggal<input type="date" id="s-mulai" value="${S.mulai}"><small id="s-ket"></small></label>
  <div class="kotak"><h3>Judul di file Excel</h3><p id="s-contoh"></p></div>
  <div class="kaki"><button class="tb polos" type="button" data-aksi="tutup-dlg">Batal</button><button class="tb" type="submit">Simpan</button></div></form>`;
  gambar(); const D = $('#dlg'); if (!D.open) D.showModal(); D.scrollTop = 0;
}
const mulai = () => keTeks(S.mulai) || (S.mulai === '' && !keTanggal(S.asli) ? S.asli : '');
function gambar() {
  $$('[data-semester]').forEach(b => b.setAttribute('aria-pressed', b.dataset.semester === S.semester));
  $('#s-ket').textContent = S.mulai ? cekTanggal({ semester: S.semester, tahun: S.tahun, berlaku: mulai() }) : 'Diisi supaya tanggal berlaku di Excel ikut berganti.';
  $('#s-contoh').innerHTML = `${e(P().sekolah.toUpperCase())} SEMESTER ${e(S.semester.toUpperCase())}<br>TAHUN PELAJARAN ${e(S.tahun)}<br>Berlaku Mulai Tanggal: ${e(mulai() || '(belum diisi)')}`;
}
export function pilihSemester(s) { S.semester = s; gambar(); }
export function isiSemester(el) { if (el.id === 's-tahun') S.tahun = el.value; else if (el.id === 's-mulai') S.mulai = el.value; else return; gambar(); }
export function simpanSemester() { const berlaku = mulai(); ubah(p => { p.semester = S.semester; p.tahun = S.tahun; p.berlaku = berlaku; }); $('#dlg').close(); beri(`${teksSemester(P())}${berlaku ? `, mulai ${berlaku}` : ''}.`); }
export const drafSemester = () => S;
