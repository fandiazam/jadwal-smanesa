// Halaman jadwal: alamat tiap tampilan, ketukan, dan pemuatan data. Isi tiap menu ada di folder ui.
import * as I from './mesin/inti.js?v=37b2fbbf';
import { sumber } from './mesin/sumber.js?v=37b2fbbf';
import { buka, simpanLokal, muatLokal, hapusLokal, sambungWeb } from './mesin/simpan.js?v=37b2fbbf';
import { repo, sambungGithub, lupakanKunci } from './mesin/github.js?v=37b2fbbf';
import { $, $$, e, ik, K, U, P, sempit, hariIni, pakai, kabar, beri, hilang, urungkan } from './ui/dasar.js?v=37b2fbbf';
import { kepalaCari, gambarCari, daftarCari } from './ui/cari.js?v=37b2fbbf';
import * as J from './ui/jadual.js?v=37b2fbbf';
import * as S from './ui/susun.js?v=37b2fbbf';
import * as G from './ui/guru.js?v=37b2fbbf';
import * as M from './ui/semester.js?v=37b2fbbf';
import * as A from './ui/aturan.js?v=37b2fbbf';
import * as O from './ui/github.js?v=37b2fbbf';
import { unduh, pakaiBuku } from './ui/unduh.js?v=37b2fbbf';

// ---------- alamat: #jadual, #susun, #guru, #kelas-x-b, #guru-45; selain itu halaman utama Cari ----------
const TAB = { cari: [kepalaCari, gambarCari], jadual: [J.kepalaJadual, J.gambarJadual], susun: [S.kepalaSusun, S.gambarSusun], guru: [G.kepalaGuru, G.gambarGuru] };
const alamat = { kelas: k => 'kelas-' + P().kelas[k].toLowerCase(), guru: t => 'guru-' + t };
function baca() {
  const h = location.hash.slice(1).toLowerCase(), t = /^guru-(\d+)$/.exec(h)?.[1], k = h.startsWith('kelas-') ? P().kelas.findIndex(n => n.toLowerCase() === h.slice(6)) : -1;
  if (k >= 0) return ['cari', { j: 'kelas', id: k }]; if (t && P().guru[+t]) return ['cari', { j: 'guru', id: String(+t) }];
  return [h === 'aturan' ? 'susun' : TAB[h] ? h : 'cari', null];
}
function pergi(h) { if (location.hash.slice(1) === h || !location.hash && h === 'cari') { U.gulir = 0; tampil(); } else location.hash = h; }      // mengetuk menu yang sedang terbuka menggulir ke atas
const utama = () => U.rute === 'cari' && !U.pilih;

/** Gambar tampilan sesuai alamat. Letak gulir halaman utama Cari diingat supaya kembali ke tempat semula. */
function tampil({ gulir = true, fokus = false } = {}) {
  const [rute, pilih] = baca(), pindah = rute !== U.rute || JSON.stringify(pilih) !== JSON.stringify(U.pilih); if (gulir && pindah && utama()) U.gulir = scrollY;
  U.rute = rute; U.pilih = pilih; if (rute !== 'jadual') U.sel = U.tukar = null; if ($('#dlg').open && pindah) $('#dlg').close();
  $$('[role=tab]').forEach(b => { const s = b.dataset.tab === rute; b.setAttribute('aria-selected', s); b.tabIndex = s ? 0 : -1; }); $$('[role=tabpanel]').forEach(s => { s.hidden = s.id !== 'hal-' + rute; });
  $('#judul').hidden = utama(); for (const f of TAB[rute]) f(); if (rute !== 'jadual') $('#panel').hidden = true;
  if (gulir) scrollTo({ top: utama() ? U.gulir : 0, behavior: 'instant' }); if (fokus) { const h = $(utama() ? '#muka h1' : '#judul h1'); h.tabIndex = -1; h.focus({ preventScroll: true }); }
}
const segarkan = () => tampil({ gulir: false });

// ---------- ketukan ----------
const AKSI = {
  balik() { pergi('cari'); },
  semester: () => M.bukaSemester(),
  'tutup-dlg': () => $('#dlg').close(),
  'aturan-baru': () => A.bukaAturan(), 'aturan-hapus': () => A.hapusAturan(),
  ringkas() { U.ringkas = true; U.sel = U.tukar = null; J.gambarJadual(); fokusUlang('[data-aksi=ringkas]'); },
  unduh, buka: () => $('#file').click(), susun: S.mulai, henti: () => U.tim?.hentikan(),
  pakai() { S.pakaiHasil(); if (sempit.matches && U.hari === 5) U.hari = 0; pergi('jadual'); },
  'buang-hasil'() { U.hasil = null; S.gambarSusun(); },
  'lihat-cek'() { U.bukaCek = !U.bukaCek; J.kepalaJadual(); J.cekKotak(); if (U.bukaCek) $('#cek-kotak').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); $('#judul .tanda').focus({ preventScroll: true }); },
  tutup() { U.sel = U.sorot = U.tukar = null; J.sorot(); J.panel(); },
  tukar() { U.tukar = J.cariTukar(); J.panel(); J.jangkau(); },
  urung() { if (urungkan()) { segarkan(); beri('Perubahan terakhir diurungkan.'); } },
  'hapus-tanda'() { U.baru = new Set(); J.gambarJadual(); },
  alihkan() { G.alihkan(); segarkan(); },
  async 'simpan-web'(b) {
    if (b) { b.disabled = true; b.textContent = 'Menyimpan…'; }
    try { K.versiWeb = await K.web.simpan(K.D, K.versiWeb); K.kotor = false; simpanLokal(K.D, K.versiWeb, false); beri(K.web.github ? 'Tersimpan. Orang lain melihatnya dalam 1–2 menit.' : 'Tersimpan. Yang membuka halaman ini sekarang melihat jadwal terbaru.', 9000); }
    catch (g) { if (g?.sandi) O.tanyaSandi(g.message); else beri(`Belum tersimpan. ${g?.message || g?.code || g}`, 10000); }
    kabar(); if (U.rute === 'susun' && !U.tim) S.gambarSusun();
  },
  'tanya-sandi': () => O.tanyaSandi(), 'atur-sandi': () => O.aturSandi(), 'salin-sandi': b => O.salinSandi(b),
  'lupa-github'() { lupakanKunci(); beri('Perangkat ini harus memasukkan kata sandi lagi untuk menyimpan.'); kabar(); S.gambarSusun(); },
  buang() {
    $('#dlg').innerHTML = `<form method="dialog" id="f-buang"><div class="pala dua"><h2 id="dlg-judul">Buang semua perubahan?</h2><button class="tutup" type="button" data-aksi="tutup-dlg" aria-label="Tutup">${ik('tutup')}</button></div><p>${K.web?.isi ? 'Jadwal di perangkat ini diganti dengan yang tersimpan di web.' : 'Jadwal di perangkat ini kembali ke jadwal awal.'} Perubahan yang belum disimpan atau diunduh akan hilang.</p><div class="kaki"><button class="tb polos" type="button" data-aksi="tutup-dlg">Batal</button><button class="tb" type="submit">Buang perubahan</button></div></form>`; $('#dlg').showModal();
  },
  async 'muat-web'() { const w = K.webBaru; K.webBaru = null; K.kotor = false; hapusLokal(); await pakaiWeb(w); segarkan(); kabar(); },
  'abaikan-web'() { K.versiWeb = K.webBaru.waktu; K.webBaru = null; simpanLokal(K.D, K.versiWeb); kabar(); },
};
async function buangSemua() { $('#dlg').close(); hapusLokal(); K.kotor = false; bersih(); if (K.web?.isi) await pakaiWeb(K.web.isi); else pakai(buka(await sumber.jadwal())); if (K.web?.github && K.D.buku) simpanLokal(K.D, K.versiWeb, false); segarkan(); kabar(); }
function bersih() { K.saatUbah(); U.urung = []; U.baru = new Set(); U.ganti = null; U.galat = U.galatFile = ''; U.sel = U.sorot = U.tukar = null; }

document.addEventListener('click', ev => {
  if (!ev.target.closest('.kolom-cari')) $('#usul').hidden = true;
  const td = ev.target.closest('td[data-s]'); if (td) { const x = td.dataset.s.split(',').map(Number); return U.sel?.join() === x.join() ? AKSI.tutup() : J.pilihSel(x); }
  const b = ev.target.closest('button'); if (!b || b.disabled) return; const s = b.dataset;
  if (s.tab) pergi(s.tab);
  else if (s.guru) pergi(alamat.guru(s.guru));
  else if (s.kelas) pergi(alamat.kelas(+s.kelas));
  else if (s.hari) { U.hari = +s.hari; U.sel = U.tukar = null; J.gambarJadual(); fokusUlang(`[data-hari="${s.hari}"]`); }
  else if (s.harikode) { U.hari = +s.harikode; U.sel = U.tukar = null; J.gambarJadual(); fokusUlang(`[data-harikode="${s.harikode}"]`); }
  else if (s.kodecari) { J.cariKode(s.kodecari); if (matchMedia('(pointer:coarse)').matches) document.activeElement?.blur(); else fokusUlang('#qk'); }
  else if (s.kodejadual) { pergi('jadual'); J.cariKode(s.kodejadual); }
  else if (s.aturan) A.bukaAturan(s.aturan);
  else if (s.utuh) { A.harusUtuh(s.utuh); segarkan(); $('#judul .tanda')?.focus({ preventScroll: true }); }
  else if (s.tambahpiket) { U.tambahPiket = s.tambahpiket; S.gambarSusun(); const [d, j] = s.tambahpiket.split(','), L = $$(`[data-piket^="${d},${j},"]`); L[L.length - 1]?.focus({ preventScroll: true }); }
  else if (s.tk) { U.tk = s.tk; U.ringkas = false; U.sel = U.tukar = null; J.gambarJadual(); fokusUlang(`[data-tk="${s.tk}"]`); }
  else if (s.calon) { J.pakaiTukar(+s.calon); segarkan(); $('.dipilih')?.scrollIntoView({ block: 'nearest' }); J.jangkau(); }
  else if (s.lihat) { const x = s.lihat.split(',').map(Number); if (x.length === 3) J.lihatSel(x); }
  else if (s.ubahguru) G.bukaGuru(s.ubahguru);
  else if (s.semester) M.pilihSemester(s.semester);
  else if (s.lama) { U.lama = +s.lama; S.gambarJalan(); fokusUlang(`[data-lama="${s.lama}"]`); }
  else if (s.bhari) { U.bhari ^= 1 << s.bhari; if (!U.bhari) U.bhari = 1 << s.bhari; S.gambarSusun(); fokusUlang(`[data-bhari="${s.bhari}"]`); }
  else if (s.btk) { const L = U.btk.includes(s.btk) ? U.btk.filter(t => t !== s.btk) : [...U.btk, s.btk]; U.btk = L.length ? L : [s.btk]; S.gambarSusun(); fokusUlang(`[data-btk="${s.btk}"]`); }
  else if (s.lipat) { U.lipat[s.lipat] = !U.lipat[s.lipat]; S.gambarSusun(); fokusUlang(`[data-lipat="${s.lipat}"]`); }
  else if (s.aksi) AKSI[s.aksi]?.(b);
});
const fokusUlang = q => $(q)?.focus({ preventScroll: true });

// ---------- isian ----------
$('#q').addEventListener('input', ev => { U.q = ev.target.value; daftarCari(); });
$('#q').addEventListener('keydown', ev => { if (ev.key !== 'Enter' || !U.q.trim()) return; const b = $('#isi-cari button[data-kelas],#isi-cari button[data-guru]'); if (b) { ev.preventDefault(); ev.target.blur(); b.click(); } });
$('#qk').addEventListener('input', ev => J.cariKode(ev.target.value));
$('#qk').addEventListener('focus', () => { $('#usul').hidden = !!U.kode || !U.qk.trim(); });
$('#qk').addEventListener('keydown', ev => { if (ev.key !== 'Enter') return; ev.preventDefault(); const b = $('#usul [data-kodecari]'); ev.target.blur(); if (b && !U.kode) b.click(); });
$('#usul').addEventListener('mousedown', ev => ev.preventDefault());      // kotak carinya tetap terpilih, jadi daftar ini tidak tertutup sebelum diketuk
$('#qa').addEventListener('input', ev => { U.qa = ev.target.value; G.gambarGuru(); });
$('#file').addEventListener('change', ev => { const f = ev.target.files[0]; ev.target.value = ''; if (f) S.bukaFile(f); });
$('#file-buku').addEventListener('change', async ev => { const f = ev.target.files[0]; ev.target.value = ''; if (f) { await pakaiBuku(f); segarkan(); } });
$('#tujuan').addEventListener('change', ev => { U.mode = ev.target.value; U.hasil = U.tim ? U.hasil : null; S.gambarSusun(); });
$('#langkah').addEventListener('change', ev => { const s = ev.target.dataset, kunci = Object.entries(s)[0]; S.isiSusun(ev.target); if (kunci) fokusUlang(`#langkah [data-${kunci[0]}="${kunci[1]}"]`); });
for (const n of ['input', 'change']) $('#dlg').addEventListener(n, ev => { const f = ev.target.form?.id, teks = /^(text|search)$/.test(ev.target.type); if (teks !== (n === 'input')) return; if (f === 'f-guru') G.isiGuru(ev.target); else if (f === 'f-semester') M.isiSemester(ev.target); else if (f === 'f-aturan') A.isiAturan(ev.target); });
$('#dlg').addEventListener('submit', ev => { ev.preventDefault(); const f = ev.target.id; if (f === 'f-guru') { if (G.simpanGuru()) segarkan(); } else if (f === 'f-semester') { M.simpanSemester(); segarkan(); } else if (f === 'f-aturan') { if (A.simpanAturan()) segarkan(); } else if (f === 'f-buang') buangSemua(); else if (['f-sandi', 'f-kunci', 'f-jadi'].includes(f)) O.kirim(ev.target).then(jadi => { kabar(); if (jadi && K.kotor) AKSI['simpan-web'](); else if (jadi) { beri('Kata sandinya benar. Perangkat ini sekarang bisa menyimpan.'); segarkan(); } else if (U.rute === 'susun' && !U.tim) S.gambarSusun(); }); });
$('#dlg').addEventListener('click', ev => { if (ev.target === ev.currentTarget) { const r = ev.currentTarget.getBoundingClientRect(); if (ev.clientY < r.top || ev.clientY > r.bottom || ev.clientX < r.left || ev.clientX > r.right) ev.currentTarget.close(); } });
document.addEventListener('touchmove', ev => { const x = document.activeElement; if (x?.type === 'search' && !ev.target.closest('.kolom-cari')) x.blur(); }, { passive: true });      // menggulir setelah mencari menutup papan ketik
document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape' && U.sel && !$('#dlg').open) return AKSI.tutup(); const t = ev.target;
  if (t.getAttribute?.('role') === 'tab' && /^Arrow(Left|Right)$/.test(ev.key)) { const L = $$('[role=tab]'), n = L[(L.indexOf(t) + (ev.key === 'ArrowRight' ? 1 : L.length - 1)) % L.length]; n.focus(); pergi(n.dataset.tab); return; }
  if (t.id === 'bungkus' && /^Arrow/.test(ev.key)) {
    ev.preventDefault(); const p = P(); let [d, j, k] = U.sel || [U.hari === 5 ? 0 : U.hari, 1, p.kelas.findIndex(n => U.tk === 'semua' || I.tingkat(n) === U.tk)];
    if (U.sel) { if (ev.key === 'ArrowDown') j++; else if (ev.key === 'ArrowUp') j--; else k += ev.key === 'ArrowRight' ? 1 : -1; if (j > p.hari[d].jam) { j = 1; d++; } if (j < 1) { d--; j = p.hari[d]?.jam; } }
    if ($(`td[data-s="${[d, j, k].join()}"]`)) { J.pilihSel([d, j, k], true); t.focus({ preventScroll: true }); }
  }
});
sempit.addEventListener('change', () => K.D && segarkan());
$('#bungkus').addEventListener('scroll', J.geser, { capture: true, passive: true }); new ResizeObserver(J.lebarBerubah).observe($('#bungkus'));
// menu tab menetap di atas; di HP baris nama sekolahnya ikut tergulung, jadi yang tinggal hanya baris tabnya
function ukurBar() { const b = $('#bar'), naik = sempit.matches ? $('#menu').offsetTop : 0, g = document.documentElement.style; g.setProperty('--naik', naik + 'px'); g.setProperty('--bar', b.offsetHeight - naik + 'px'); }
new ResizeObserver(ukurBar).observe($('#bar'));
new MutationObserver(() => $('#dlg').open && hilang()).observe($('#dlg'), { attributeFilter: ['open'] });
try { history.scrollRestoration = 'manual'; } catch { /* abaikan */ }
addEventListener('hashchange', () => K.D && tampil({ fokus: true }));

// ---------- mulai ----------
async function pakaiWeb(w) { const d = buka(w.isi); d.buku = w.buku ? await K.web.ambilBuku(w.buku) : K.web?.github ? K.D?.buku || null : null; K.versiWeb = w.waktu; bersih(); pakai(d); }
async function saatWeb(w) { if (K.web) K.web.isi = w; if (w.waktu === K.versiWeb) return; if (K.kotor) { K.webBaru = w; kabar(); return; } await pakaiWeb(w); segarkan(); }
async function awal() {
  const lokal = await muatLokal(); if (lokal) { K.versiWeb = lokal.versiWeb; K.kotor = lokal.kotor; } pakai(lokal?.d || buka(await sumber.jadwal()));
  if (sempit.matches) { U.hari = Math.max(0, hariIni()); U.tk = 'X'; } if (matchMedia('(pointer:coarse)').matches) U.lama = 180;
  tampil({ gulir: false }); kabar(); if (!window.claude?.use) { K.claude = false; if (repo()) { if (!lokal) K.versiWeb = K.D.waktu; K.web = sambungGithub(saatWeb, K.versiWeb); kabar(); if (U.rute === 'susun') S.gambarSusun(); } return; }
  window.claude.use('downloads').catch(() => null).then(x => { K.unduhan = x; if (U.rute === 'jadual') J.kepalaJadual(); if (U.rute === 'susun' && !U.tim) S.gambarSusun(); });
  K.web = await sambungWeb(saatWeb, () => kabar()); kabar();
}
// saat versi baru halaman terbit, kembalikan tampilan dan isian yang sedang dibuka
const TETAP = ['q', 'qa', 'qk', 'kode', 'ringkas', 'hari', 'tk', 'mode', 'lama', 'bhari', 'btk', 'lipat', 'gulir'];
window.claude?.hot?.snapshot?.(() => ({ ui: Object.fromEntries(TETAP.map(k => [k, U[k]])), y: scrollY, dlg: $('#dlg').open ? { f: $('#dlg form').id, isi: $('#dlg form').id === 'f-guru' ? G.drafGuru() : $('#dlg form').id === 'f-aturan' ? A.drafAturan() : M.drafSemester() } : null }));
awal().then(() => window.claude?.hot?.ready?.(s => { if (!s?.ui) return; Object.assign(U, s.ui); $('#qa').value = U.qa; segarkan(); scrollTo(0, s.y || 0); if (s.dlg?.f === 'f-guru') G.pulihGuru(s.dlg.isi); else if (s.dlg?.f === 'f-aturan') A.pulihAturan(s.dlg.isi); else if (s.dlg?.f === 'f-semester') M.bukaSemester(s.dlg.isi); }))
  .catch(g => { $('main').innerHTML = `<div class="kotak" style="margin-top:28px;display:grid;gap:12px"><h2>Jadwal tidak bisa dimuat</h2><p>${e(g.message)}</p><p>Muat ulang halaman ini. Kalau tetap sama, tekan tombol di bawah untuk kembali ke jadwal awal, atau hubungi pengembangnya.</p><div class="deret"><button class="tb" id="b-pulih">Kembali ke jadwal awal</button></div></div>`; $('#b-pulih').onclick = () => { hapusLokal(); location.reload(); }; });
