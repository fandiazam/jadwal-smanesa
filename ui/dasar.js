// Keadaan bersama dan pembantu kecil untuk semua menu.
import * as I from '../mesin/inti.js?v=f0e087b3';
import { simpanLokal } from '../mesin/simpan.js?v=f0e087b3';

export const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
/** Teks aman untuk HTML; rentang seperti 1–4 tidak terpotong di ujung baris. */
export const e = s => String(s ?? '').replace(/(\d)–(?=\d)/g, '$1–\u2060').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const ribu = n => Number(n).toLocaleString('id-ID'), ik = n => `<svg class="ik" aria-hidden="true"><use href="#i-${n}"/></svg>`;
export const sempit = matchMedia('(max-width:820px)'), TK = ['X', 'XI', 'XII'], HARI = I.HARI, dua = I.dua;
export const hari = d => sempit.matches ? HARI[d].slice(0, 3) : HARI[d];
/** Tinggi menu tab yang menetap di atas layar. */
export const tinggiBar = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar')) || 0;
export const hariIni = () => { const d = new Date().getDay(); return d >= 1 && d <= 5 ? d - 1 : -1; };

/** K: data. U: tampilan. */
export const K = { D: null, mapel: {}, cek: null, web: null, versiWeb: null, kotor: false, webBaru: null, unduhan: undefined, claude: !!window.claude };      // unduhan: undefined = masih ditanyakan, null = tidak tersedia
export const U = { rute: 'cari', pilih: null, q: '', gulir: 0, qa: '', hari: 5, tk: 'semua', sel: null, tukar: null, sorot: null, qk: '', kode: null, ringkas: false, geser: 0, baru: new Set(), bukaCek: false, urung: [], mode: 'ubah', lama: 60, bhari: 31, btk: [...TK], lipat: {}, tim: null, hasil: null, mustahil: false, t0: 0, tahap: '', galat: '', ganti: null };      // qk, kode: isi kotak cari di Jadual dan kode guru yang ketemu; ringkas: hanya kolom kelas yang diajar guru itu; geser: letak geser ke samping tabel jadual; gulir: letak halaman utama Cari; lipat: bagian langkah yang sedang diubah; ganti: yang berubah dibanding file sebelumnya
export const P = () => K.D.p;

export const pendek = t => P().guru[t]?.nama.split(',')[0].replace(/\s+S\.\s?Pd.*$/, '') ?? 'Tidak dikenal';
export const sapaan = t => { const w = pendek(t).replace(/^(Drs?|Dra|Hj?)\.\s*/, '').split(' '); return w.find(x => x.replace(/\W/g, '').length > 2) || w[0]; };
const FAM = { PAI: 'agama', PANC: 'agama', INDO: 'bahasa', ING: 'bahasa', 'ING L': 'bahasa', JAWA: 'bahasa', JERMAN: 'bahasa', MAT: 'mat', 'MAT L': 'mat', FIS: 'ipa', BIO: 'ipa', KIM: 'ipa', SEJ: 'ips', GEO: 'ips', EKO: 'ips', SOS: 'ips', SENI: 'seni', PJOK: 'seni', TIK: 'tik', KKA: 'tik', BK: 'bk' };
export const fam = m => 'f-' + (FAM[m] || 'bk'), famGuru = t => fam(I.mapelGuru(P().guru[t]?.tugas || '')[0]);
export const mapelDi = (t, k) => K.mapel[t + '|' + k] || [], namaMapel = L => L.map(m => I.MAPEL[m] || m).join(' / ');
/** Guru t cocok dengan kata cari: kode, nama, atau mapel. */
export function cocokGuru(t, g, q) {
  if (!q) return true; if (/^\d+$/.test(q)) return t === String(+q) || dua(t).startsWith(q); if (!g) return false; const k = q.toLowerCase(), M = I.mapelGuru(g.tugas);
  return g.nama.toLowerCase().includes(k) || g.tugas.toLowerCase().includes(k) || namaMapel(M).toLowerCase().includes(k) || M.includes(q.toUpperCase());
}
export const jamGuru = t => P().beban.reduce((n, b) => n + (b[0] === t ? b[2] : 0), 0);
export const kodeKosong = () => (P().kode || Object.keys(P().guru)).filter(t => !jamGuru(t)).sort(I.urutKode);
export const teksSemester = p => `Semester ${p.semester} ${p.tahun}`;
/** Kelas satu tingkat: [[huruf, indeks]], dan jumlah kelas terbanyak per tingkat untuk lebar kolom. */
export const kelasTk = tk => P().kelas.flatMap((n, k) => I.tingkat(n) === tk ? [[n.split('-')[1], k]] : []);
export const lebarTk = () => Math.max(...TK.map(tk => kelasTk(tk).length));
export const kosong = () => K.cek.terisi === 0;

// ---------- data berubah ----------
export function segar() {
  K.mapel = I.mapelKelas(P()); K.cek = I.periksa(P(), P().grid);
  const n = kosong() ? 0 : K.cek.salah, l = $('#lencana'); l.hidden = !n; l.textContent = n > 99 ? '99+' : n;
  $('#sekolah').textContent = P().sekolah; $('#semester').innerHTML = `${e(P().semester)} ${e(P().tahun)}${P().berlaku ? `<small>mulai ${e(P().berlaku)}</small>` : ''}`;
}
export function pakai(d) { K.D = d; segar(); }
export function tandai() { K.kotor = true; K.D.waktu = new Date().toISOString(); simpanLokal(K.D, K.versiWeb); kabar(); }
/** Ubah data lewat satu pintu supaya selalu bisa diurungkan. */
export function ubah(f, { tandaBaru = false } = {}) {
  const lama = P(), p = structuredClone(lama); f(p); simpanUrung(); K.D.p = p; segar(); const b = I.beda(p, lama.grid, p.grid); if (b.length) U.baru = new Set(tandaBaru ? b.map(x => x.slice(0, 3).join()) : []);
  K.saatUbah?.(); tandai(); return b.length;
}
export function simpanUrung() { U.urung.push({ ...K.D, ganti: U.ganti }); if (U.urung.length > 25) U.urung.shift(); }
export function urungkan() {
  const d = U.urung.pop(); if (!d) return false; const kini = P(), sama = d.p.kelas.join() === kini.kelas.join() && d.p.hari.every((h, i) => h.jam === kini.hari[i].jam); U.baru = new Set(sama ? I.beda(d.p, kini.grid, d.p.grid).map(x => x.slice(0, 3).join()) : []);
  U.ganti = d.ganti; delete d.ganti; K.D = d; U.sel = U.sorot = U.tukar = null; segar(); K.saatUbah?.(); tandai(); return true;
}

// ---------- pemberitahuan ----------
let jam = 0, tadi = 0;
export function beri(teks, lama = 5000) {
  const t = $('#toast'), kini = performance.now(); if (kini - tadi < 60) teks = `${t.textContent} ${teks}`; tadi = kini;      // dua pesan sekaligus digabung
  t.textContent = teks; t.hidden = false; try { t.hidePopover(); t.showPopover(); } catch { /* browser lama: tampil biasa */ }      // popover supaya tetap di atas lembar isian
  clearTimeout(jam); jam = setTimeout(hilang, lama);
}
export function hilang() { const t = $('#toast'); try { t.hidePopover(); } catch { /* abaikan */ } t.hidden = true; }
export function kabar() {
  let teks = '', aksi = ''; const tb = (a, s) => `<button class="tb" data-aksi="${a}">${s}</button>`, taut = (a, s) => `<button class="taut" data-aksi="${a}">${s}</button>`;
  if (K.webBaru) { teks = 'Ada jadwal yang lebih baru di web, sedangkan di perangkat ini ada perubahan yang belum disimpan.'; aksi = tb('muat-web', 'Pakai yang di web') + taut('abaikan-web', 'Tetap yang ini'); }
  else if (K.kotor && K.web?.github) { teks = 'Perubahan hanya tersimpan di perangkat ini. Orang lain masih melihat jadwal lama.'; aksi = tb(K.web.boleh ? 'simpan-web' : 'tanya-sandi', 'Simpan untuk semua') + taut('buang', 'Buang perubahan'); }
  else if (K.kotor && K.web?.boleh) { teks = 'Perubahan belum disimpan ke web. Orang lain masih melihat jadwal lama.'; aksi = tb('simpan-web', 'Simpan ke web') + taut('buang', 'Buang perubahan'); }
  else if (K.kotor) { teks = 'Perubahan hanya tersimpan di perangkat ini.'; aksi = taut('buang', 'Buang semua perubahan'); }
  const el = $('#kabar'), dulu = el.offsetHeight, y = scrollY; el.hidden = !teks; if ($('#kabar-teks').textContent !== teks) $('#kabar-teks').textContent = teks; $('#kabar-aksi').innerHTML = aksi;
  const beda = el.offsetHeight - dulu; if (beda && y > el.offsetTop && !CSS.supports('overflow-anchor', 'auto')) scrollBy(0, beda);      // isi yang sedang dibaca tidak ikut bergeser
}
