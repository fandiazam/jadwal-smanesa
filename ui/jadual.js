// Menu Jadual: tabel 30 kelas seperti sheet jadual, pencarian kode guru, hasil pemeriksaan, dan tukar jam.
import * as I from '../mesin/inti.js?v=f0e087b3';
import { $, $$, e, ik, ribu, K, U, P, HARI, TK, dua, hari, sempit, tinggiBar, pendek, fam, famGuru, mapelDi, namaMapel, jamGuru, cocokGuru, kosong, ubah, beri } from './dasar.js?v=f0e087b3';
import { perluBuku } from './unduh.js?v=f0e087b3';

export function kepalaJadual() {
  const c = K.cek, n = c.salah;
  $('#judul').innerHTML = `<div class="baris"><h1>Jadual</h1>${K.claude && K.unduhan === null || kosong() || perluBuku() && !K.web.boleh ? '' : `<button class="tb" data-aksi="unduh">${ik('unduh')}<span>Unduh Excel</span></button>`}</div>${kosong() ? `<button class="tanda kosong" data-tab="susun">${ik('awas')}<span>Jadual masih kosong. Mulai menyusun</span></button>` : `<button class="tanda${n ? ' buruk' : ''}" data-aksi="lihat-cek" aria-expanded="${U.bukaCek}">${ik(n ? 'awas' : 'beres')}<span>${n ? `${ribu(n)} pelanggaran aturan` : 'Sesuai semua aturan'}${c.catatan ? `, ${c.catatan} catatan` : ''}</span></button>`}`;
}
const jamHari = t => P().grid.map(h => h.flat().filter(x => x === t).length);      // jam guru t di jadual tiap hari
const kelasDiajar = t => { const s = new Set(); P().grid.forEach(h => h.forEach(b => b.forEach((x, k) => { if (x === t) s.add(k); }))); return s; };

// ---------- cari kode guru, seperti sel AH6 di sheet jadual ----------
/** Isi kotak cari -> {t} satu guru, {pilihan: [t]}, {pesan}, atau {} kalau kosong. */
function artikan(q) {
  q = q.trim(); if (!q) return {}; const p = P(), L = Object.keys(p.guru).filter(t => jamGuru(t) || jamHari(t).some(Boolean)).sort(I.urutKode), n = /^\d+/.exec(q)?.[0];
  if (n) { const t = String(+n); return L.includes(t) ? { t } : { pesan: `Kode ${n} tidak punya jam di jadual.` }; }
  const k = q.toLowerCase(), depan = t => pendek(t).toLowerCase().split(/\s+/).some((_, i, W) => W.slice(i).join(' ').startsWith(k)) ? 0 : 1, C = L.filter(t => cocokGuru(t, p.guru[t], q)).sort((a, b) => depan(a) - depan(b)); return C.length === 1 ? { t: C[0] } : C.length ? { pilihan: C } : { pesan: `Tidak ada guru yang cocok dengan “${q}”.` };
}
export function cariKode(q) {
  const lama = U.kode; U.qk = q; U.kode = artikan(q).t || null;
  if (U.kode !== lama) { U.ringkas = !!U.kode && (lama ? U.ringkas : sempit.matches); U.sel = U.sorot = U.tukar = null; const n = U.kode && jamHari(U.kode); if (n && U.hari !== 5 && !n[U.hari]) U.hari = Math.max(0, n.findIndex(Boolean)); }      // di HP mulai dari kelas yang diajar saja supaya muat selebar layar
  $('#usul').hidden = !!U.kode || !q.trim(); gambarJadual();
}
/** Hasil pencarian: jumlah jam tiap hari, sekaligus pemilih hari selama ada kode yang dicari. */
function temuan() {
  const el = $('#temuan'), a = artikan(U.qk), p = P(), { t } = a, L = a.pilihan || [], u = $('#usul'); if (t || !U.qk.trim()) u.hidden = true;
  u.innerHTML = a.pesan ? `<p>${e(a.pesan)}</p>` : L.slice(0, 20).map(t => `<button data-kodecari="${e(t)}"><span class="no ${famGuru(t)}">${e(dua(t))}</span><span>${e(pendek(t))}</span></button>`).join('') + (L.length > 20 ? `<p>dan ${L.length - 20} lagi. Tulis lebih lengkap.</p>` : '');
  if (!t) { el.innerHTML = ''; return; }
  const n = jamHari(t), total = n.reduce((x, y) => x + y, 0), mau = jamGuru(t), hr = (d, x, nama, l) => `<button data-harikode="${d}" aria-pressed="${U.hari === d}" aria-label="${l}, ${x} jam"${x ? '' : ' class="nihil"'}><b>${x}</b>${nama}</button>`;
  el.innerHTML = `<div class="temuan"><div class="siapa"><span class="no ${famGuru(t)}">${e(dua(t))}</span><div><h2>${e(pendek(t))}</h2><p>${e(namaMapel(I.mapelGuru(p.guru[t].tugas)) || p.guru[t].tugas)}, ${total === mau ? `${total} jam di ${kelasDiajar(t).size} kelas` : `baru terpasang ${total} dari ${mau} jam`}</p></div></div>
  <div class="jumlah-hari" role="group" aria-label="Jumlah jam tiap hari">${HARI.map((h, d) => hr(d, n[d], hari(d), h)).join('')}${hr(5, total, 'Semua', 'Semua hari')}</div></div>`;
}

// ---------- tabel ----------
let kolom = { N: 30, satu: false, rapat: false };          // tabel yang sedang tampil; satu: kelas satu tingkat, cukup hurufnya; rapat: XII-H ditulis dua baris supaya semua kelas muat
const lebar = () => $('#bungkus').clientWidth || innerWidth - 40, rapat = () => !kolom.satu && (lebar() - 36) / kolom.N < 37;
export function lebarBerubah() { if (U.rute !== 'jadual' || !K.D || !$('#bungkus').clientWidth) return; $('#bungkus').style.setProperty('--l', lebar() + 'px'); if (rapat() !== kolom.rapat) gambarJadual(); }      // --l: lebar yang terlihat, supaya tulisan istirahat selalu di tengah layar
export function gambarJadual() {
  U.kode = artikan(U.qk).t || null; const p = P(), t = U.kode, diajar = t && U.ringkas ? kelasDiajar(t) : null, kls = p.kelas.map((n, k) => [n, k]).filter(([n, k]) => diajar?.size ? diajar.has(k) : U.tk === 'semua' || I.tingkat(n) === U.tk), N = kls.length, buruk = new Set(), n = t ? jamHari(t) : null;
  if ($('#qk').value !== U.qk) $('#qk').value = U.qk; temuan();
  $('#p-hari').hidden = !!t; $('#p-hari').innerHTML = [0, 1, 2, 3, 4, 5].map(d => `<button data-hari="${d}" aria-pressed="${U.hari === d}">${d === 5 ? 'Semua' : hari(d).slice(0, 3)}</button>`).join('');
  $('#p-tk').innerHTML = (t ? `<button data-aksi="ringkas" aria-pressed="${!!diajar?.size}">Kelasnya saja</button>` : '') + [...TK, 'semua'].map(x => `<button data-tk="${x}" aria-pressed="${!diajar?.size && U.tk === x}" aria-label="${x === 'semua' ? 'Semua kelas' : `Kelas ${x}`}">${t ? '' : x === 'semua' ? '' : '<span class="panjang">Kelas </span>'}${x === 'semua' ? 'Semua' : x}${x === 'semua' && !t ? '<span class="panjang"> kelas</span>' : ''}</button>`).join('');
  cekKotak(); const b = U.baru.size; $('#jejak').hidden = !b && !U.urung.length;
  $('#jejak').innerHTML = `${b ? `<span>${ribu(b)} jam berubah, ditandai sudut gelap</span>` : ''}${U.urung.length ? '<button class="taut" data-aksi="urung">Urungkan</button>' : ''}${b ? '<button class="taut" data-aksi="hapus-tanda">Hapus tanda</button>' : ''}`;
  if (!kosong()) for (const a of K.cek.daftar) if (a.jenis === 'wajib' && a.id !== 'kosong') for (const c of a.kasus) for (const s of c.sel) buruk.add(s.join());
  const pita = (c, teks, awal = '') => `<tr class="${c}"><th scope="row">${awal}</th><td colspan="${N}"><span>${e(teks)}</span></td></tr>`, kepala = x => { const [tk, h] = x.split('-'); return kolom.satu ? e(h) : kolom.rapat ? `<small>${tk}</small>${e(h)}` : e(x); };
  kolom = { N, satu: !diajar?.size && U.tk !== 'semua' }; kolom.rapat = rapat();
  const buka = `<table class="grid"${N > 10 ? ` style="min-width:${36 + N * (kolom.rapat ? 29 : 37)}px"` : ''}><colgroup><col style="width:36px"><col span="${N}"></colgroup>`;      // baris nama kelas dan isinya dua tabel berkolom sama; lihat geser
  $('#bungkus').innerHTML = p.hari.map((h, d) => U.hari !== 5 && U.hari !== d ? '' : `<section class="blok" aria-label="${HARI[d]}"${diajar?.size && !sempit.matches ? ` style="max-width:${36 + N * 96}px"` : ''}>
    <div class="pucuk"><h2>${HARI[d]}${n ? ` <small>${n[d] ? `${n[d]} jam` : 'tidak mengajar'}</small>` : ''}</h2><div class="geser" aria-hidden="true">${buka}<tr class="kep"><th></th>${kls.map(([x]) => `<th class="kuat-${I.tingkat(x)}">${kepala(x)}</th>`).join('')}</tr></table></div></div>
    <div class="geser">${buka}<thead><tr><th scope="col"><span class="kabur">Jam</span></th>${kls.map(([x]) => `<th scope="col"><span class="kabur">${e(x)}</span></th>`).join('')}</tr></thead><tbody>${h.awal ? pita('nol', h.awal, '0') : ''}
    ${p.grid[d].map((r, j) => `<tr><th scope="row">${j + 1}</th>${kls.map(([x, k]) => { const v = r[k], s = `${d},${j + 1},${k}`; return `<td data-s="${s}" class="${v ? I.tingkat(x) : 'kosong'}${buruk.has(s) ? ' salah' : ''}${U.baru.has(s) ? ' baru' : ''}">${e(v)}</td>`; }).join('')}</tr>${h.jeda[j + 1] && j + 1 < h.jam ? pita('jeda', h.jeda[j + 1]) : ''}`).join('')}
    ${h.jeda[h.jam] ? pita('jeda', h.jeda[h.jam]) : ''}${h.akhir ? pita('nol', h.akhir) : ''}</tbody></table></div></section>`).join('');
  if (U.geser) $$('#bungkus .geser').forEach(x => { x.scrollLeft = U.geser; }); sorot(); panel();
}
/** Kalau kelasnya tidak muat selebar layar, semua hari dan baris nama kelasnya bergeser ke samping bersama. */
export function geser({ target: x }) { if (!x.classList?.contains('geser') || Math.abs(x.scrollLeft - U.geser) < 1) return; U.geser = x.scrollLeft; $$('#bungkus .geser').forEach(q => { if (q !== x) q.scrollLeft = U.geser; }); }
let cekTampil = null;                                   // hasil periksa yang sedang ditampilkan; rincian yang dibuka tidak tertutup selama hasilnya sama
export function cekKotak() {
  $('#cek-kotak').hidden = !U.bukaCek || kosong(); if ($('#cek-kotak').hidden || cekTampil === K.cek) return; cekTampil = K.cek;
  $('#cek').innerHTML = K.cek.daftar.map(a => { const n = a.kasus.length; return n ? `<li class="${a.jenis}"><details><summary>${ik('awas')}<span>${e(a.judul)}</span><em>${ribu(n)}</em></summary><ul class="kasus">${a.kasus.slice(0, 60).map(c => `<li><button data-lihat="${c.sel[0]?.join() || ''}">${e(c.teks)}</button>${a.id === 'pecah' ? `<button class="taut" data-utuh="${e(c.t)}">Jadikan harus 2+2</button>` : ''}</li>`).join('')}${n > 60 ? `<li>dan ${ribu(n - 60)} lagi</li>` : ''}</ul></details></li>` : `<li class="rapi">${ik('beres')}<span>${e(a.judul)}</span></li>`; }).join('');
}
/** Sorot satu kode di tabel: guru di sel yang sedang dipilih, selain itu kode yang dicari. */
export function sorot() {
  const T = $('#bungkus'), t = U.sel ? U.sorot : U.kode; T.classList.toggle('sorot', !!t); T.querySelectorAll('.sama,.dipilih').forEach(x => x.classList.remove('sama', 'dipilih'));
  if (t) T.querySelectorAll('td[data-s]').forEach(x => { if (x.textContent === t) x.classList.add('sama'); });
  if (U.sel) T.querySelector(`td[data-s="${U.sel.join()}"]`)?.classList.add('dipilih');
}

// ---------- tukar jam ----------
function rangkai([d, j, k]) { const g = P().grid[d], t = g[j - 1][k]; let a = j, b = j; while (a > 1 && g[a - 2][k] === t) a--; while (b < g.length && g[b][k] === t) b++; return { d, a, L: b - a + 1, k, t }; }
function tukarkan(grid, r, d, a) { const n = I.salin(grid); for (let i = 0; i < r.L; i++) { const x = n[r.d][r.a - 1 + i][r.k]; n[r.d][r.a - 1 + i][r.k] = n[d][a - 1 + i][r.k]; n[d][a - 1 + i][r.k] = x; } return n; }
export function cariTukar() {
  const p = P(), r = rangkai(U.sel), hasil = []; if (!r.t) return hasil;
  p.hari.forEach((h, d) => {
    for (let a = 1; a + r.L - 1 <= h.jam; a++) {
      if (d === r.d && a < r.a + r.L && r.a < a + r.L) continue;
      const g = p.grid[d], isi = Array.from({ length: r.L }, (_, i) => g[a - 1 + i][r.k]);
      if (a > 1 && g[a - 2][r.k] && g[a - 2][r.k] === isi[0] || a + r.L - 1 < h.jam && g[a + r.L - 1][r.k] && g[a + r.L - 1][r.k] === isi[r.L - 1]) continue;
      if (isi.every(t => t === r.t)) continue;
      const c = I.periksa(p, tukarkan(p.grid, r, d, a)); if (c.salah > K.cek.salah) continue;
      hasil.push({ d, a, isi, dc: c.catatan - K.cek.catatan, ds: c.salah - K.cek.salah });
    }
  });
  return hasil.sort((x, y) => x.ds - y.ds || x.dc - y.dc || x.d - y.d || x.a - y.a);
}
export function pakaiTukar(i) { const c = U.tukar[i], r = rangkai(U.sel); ubah(p => { p.grid = tukarkan(p.grid, r, c.d, c.a); }, { tandaBaru: true }); U.sel = [c.d, c.a, r.k]; U.tukar = null; if (U.hari !== 5) U.hari = c.d; beri(`Ditukar ke ${HARI[c.d]} jam ${rentang(c.a, r.L)}.`); }
const rentang = (a, L) => L > 1 ? `${a}–${a + L - 1}` : a;

export function panel() {
  const el = $('#panel'); el.hidden = !U.sel || U.rute !== 'jadual'; if (el.hidden) return;
  const r = rangkai(U.sel), p = P(), id = U.sel.join(), soal = kosong() ? [] : K.cek.daftar.flatMap(a => a.kasus.filter(c => c.sel.some(s => s.join() === id)).map(c => [a, c]));
  el.innerHTML = `<div class="pala"><span class="no ${r.t ? fam(mapelDi(r.t, r.k)[0]) : `kuat-${I.tingkat(p.kelas[r.k])}`}">${e(r.t ? dua(r.t) : p.kelas[r.k])}</span><div><h3>${r.t ? e(pendek(r.t)) : 'Jam kosong'}</h3><p>${r.t ? `${e(namaMapel(mapelDi(r.t, r.k)) || p.guru[r.t]?.tugas || '')} di ` : ''}${e(p.kelas[r.k])}, <span class="utuh">${HARI[r.d]} jam ${rentang(r.a, r.L)}</span></p></div><button class="tutup" data-aksi="tutup" aria-label="Tutup">${ik('tutup')}</button></div>
  ${soal.map(([a, c]) => `<p class="soal${a.jenis === 'wajib' ? ' buruk' : ''}"><b>${e(a.judul)}.</b> ${e(c.teks)}</p>`).join('')}
  <div class="deret">${r.t ? `<button class="tb" data-aksi="tukar">Tukar jam</button><button class="tb garis" data-guru="${e(r.t)}">Jadwal guru</button>` : ''}<button class="tb garis" data-kelas="${r.k}">Kelas ${e(p.kelas[r.k])}</button></div>
  ${U.tukar ? U.tukar.length ? `<div class="calon">${U.tukar.map((c, i) => `<button data-calon="${i}"><span><b>${HARI[c.d]} jam ${rentang(c.a, r.L)}</b>, tukar dengan ${e([...new Set(c.isi)].map(t => t ? `${dua(t)} ${pendek(t)}` : 'jam kosong').join(' dan '))}</span>${c.ds < 0 ? `<small>${-c.ds} pelanggaran hilang</small>` : c.dc ? `<small>${c.dc > 0 ? '+' : ''}${c.dc} catatan</small>` : ''}</button>`).join('')}</div>` : '<p class="soal">Tidak ada jam lain di kelas ini yang bisa langsung ditukar tanpa melanggar aturan. Coba menu Susun, pilih “Perbaiki jadwal yang ada”.</p>' : ''}`;
}
export function pilihSel(x, gulir) {
  U.sel = x; U.tukar = null; U.sorot = P().grid[x[0]][x[1] - 1][x[2]] || null; sorot(); panel(); const td = $(`td[data-s="${x.join()}"]`); if (gulir) td?.scrollIntoView({ block: 'center', inline: 'center' }); jangkau(td);
}
/** Geser halaman kalau sel yang dipilih tertutup panel (di HP). */
export function jangkau(td = $('.dipilih')) { if (!td || $('#panel').hidden || !sempit.matches) return; const a = td.getBoundingClientRect(), b = $('#panel').getBoundingClientRect().top - 16, atas = tinggiBar() + td.closest('.blok').querySelector('.pucuk').offsetHeight + 6; if (a.bottom > b) scrollBy({ top: Math.min(a.bottom - b, a.top - atas) }); }
export function lihatSel(x) { if (U.kode && U.ringkas && !kelasDiajar(U.kode).has(x[2])) U.ringkas = false; if (sempit.matches) { U.hari = x[0]; U.tk = I.tingkat(P().kelas[x[2]]); } else { if (U.hari !== 5) U.hari = x[0]; if (U.tk !== 'semua') U.tk = I.tingkat(P().kelas[x[2]]); } gambarJadual(); pilihSel(x, true); }
