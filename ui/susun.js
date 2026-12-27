// Menu Susun: langkah memeriksa data, lalu menjalankan penyusun dan memakai hasilnya.
import * as I from '../mesin/inti.js?v=f0e087b3';
import * as B from '../mesin/buku.js?v=f0e087b3';
import { Xls } from '../mesin/xls.js?v=f0e087b3';
import { byteXls } from '../mesin/simpan.js?v=f0e087b3';
import { susunTim, siapkanMesin } from '../mesin/tim.js?v=f0e087b3';
import { $, e, ik, ribu, K, U, P, HARI, TK, dua, hari, pendek, jamGuru, kosong, teksSemester, pakai, tandai, ubah, simpanUrung, beri } from './dasar.js?v=f0e087b3';
import { pita } from './pita.js?v=f0e087b3';
import { ketAturan, EMPAT } from './aturan.js?v=f0e087b3';
import { cekTanggal } from './semester.js?v=f0e087b3';
import { kotakGithub } from './github.js?v=f0e087b3';
import { perluBuku } from './unduh.js?v=f0e087b3';

const nama = t => `${dua(t)} ${pendek(t)}`, depan = s => s.split(',')[0], keGuru = (t, teks) => t ? `<button data-ubahguru="${e(t)}">${e(teks)}</button>` : e(teks), namaM = m => I.MAPEL[m] || m;
const pilihan = (atribut, kini, isi, label) => `<select ${atribut}${label ? ` aria-label="${e(label)}"` : ''}>${isi.map(([v, s]) => `<option value="${e(v)}"${String(v) === String(kini) ? ' selected' : ''}>${e(s)}</option>`).join('')}</select>`;
const angka = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => [a + i, a + i]), PECAH = [[0, 'Biasa'], [3, '3 jam berjajar'], [5, '5 jam jadi 3+2']];
const lipat = (id, buka, tutup) => `<div class="deret"><button class="tb garis" data-lipat="${id}" aria-expanded="${!!U.lipat[id]}">${U.lipat[id] ? tutup : buka}</button></div>`;

export function kepalaSusun() {
  $('#judul').innerHTML = '<h1>Susun jadwal</h1><p>Periksa datanya dari langkah pertama, lalu jadwalnya disusun otomatis menurut semua aturan.</p>';
}

// ---------- langkah ----------
function lSemester() { const p = P(), soal = cekTanggal(p); return { judul: 'Semester', awas: !!soal, isi: `<p><b>${e(teksSemester(p))}</b>${p.berlaku ? `, berlaku mulai ${e(p.berlaku)}` : ''}.</p><p class="redup">Tulisan ini juga masuk ke judul semua sheet di file Excel.</p>${soal ? `<ul class="butir gawat"><li>${e(soal)}</li></ul>` : ''}<div class="deret"><button class="tb garis" data-aksi="semester">Ubah semester</button></div>` }; }
function lGuru(c) {
  const p = P(), G = U.ganti, soal = [...c.mati, ...c.kosong].filter(x => x.k !== undefined || x.t);
  const L = G ? [['guru baru', G.baru.map(x => [x.t, `${nama(x.t)}${x.dulu ? `, menggantikan ${depan(x.dulu)}` : ''}`])], ['guru ganti kode', G.pindah.map(x => [x.t, `${depan(x.nama)}, ${dua(x.dari)} menjadi ${dua(x.t)}`])], ['guru ganti mapel', G.mapel.map(x => [x.t, `${nama(x.t)}, sekarang ${x.tugas}`])], ['guru tidak mengajar lagi', G.pergi.map(x => [null, `${dua(x.t)} ${depan(x.nama)}`])]].filter(([, B]) => B.length) : [];
  return { judul: 'Guru dan jam mengajar', awas: soal.length > 0, isi: `<p>${Object.keys(p.guru).filter(jamGuru).length} guru, ${ribu(p.beban.reduce((n, b) => n + b[2], 0))} jam seminggu. File Excel-nya <b>${e(K.D.nama)}</b>.</p>
    ${U.mode === 'nol' ? '<p class="redup">Kalau JAM dan piket sudah diganti di Excel, buka file itu di sini. Sheet jadualnya boleh kosong.</p>' : ''}${U.galatFile ? `<p class="soal buruk">${e(U.galatFile)}</p>` : ''}
    ${L.length ? `<div class="kotak"><h3>Berubah dari data sebelumnya</h3>${L.map(([j, B]) => `<details class="lipat"${B.length < 7 ? ' open' : ''}><summary>${B.length} ${j}</summary><ul class="butir">${B.map(([t, s]) => `<li>${keGuru(t, s)}</li>`).join('')}</ul></details>`).join('')}<p class="redup" style="margin-top:10px">Aturan pribadi mengikuti orangnya, bukan nomor kodenya. Guru baru memakai aturan mapelnya.</p></div>` : G ? '<p class="redup">Kode dan gurunya sama dengan data sebelumnya.</p>' : ''}
    ${soal.length ? `<ul class="butir gawat">${soal.slice(0, 12).map(x => `<li>${keGuru(x.t, x.teks)}</li>`).join('')}${soal.length > 12 ? `<li>dan ${soal.length - 12} lagi</li>` : ''}</ul>` : ''}
    <div class="deret"><button class="tb" data-aksi="buka">${ik('buka')}Buka file Excel</button><button class="tb garis" data-tab="guru">Ganti guru atau jam</button></div>` };
}
function lPiket() {
  const p = P(), semua = Object.keys(p.guru).sort(I.urutKode).map(t => [t, nama(t)]), masih = kosong() ? [] : K.cek.daftar.find(a => a.id === 'piket').kasus, kata = { guru: 'guru', wk: 'WK' };
  const kolom = (d, j) => { const L = [...p.piket[d][j]], k = `${d},${j}`; if (!L.length || U.tambahPiket === k && L.length < I.PIKET_MAKS) L.push(''); return `<div><span class="redup">${j === 'wk' ? 'WK' : 'Guru'}</span>${L.map((t, i) => pilihan(`class="pilih" data-piket="${k},${i}"`, t, [['', t ? 'Hapus dari piket' : `Pilih ${kata[j]}`], ...semua], `Piket ${kata[j]} ${i + 1}, ${HARI[d]}`)).join('')}${L.length < I.PIKET_MAKS && L[L.length - 1] ? `<button class="tambah" data-tambahpiket="${k}">${ik('tambah')}Tambah ${kata[j]}</button>` : ''}</div>`; };
  return { judul: 'Petugas piket', awas: masih.length > 0, isi: (U.lipat.piket
    ? `<div class="kotak piket">${HARI.map((h, d) => `<div><h3>${h}</h3>${kolom(d, 'guru')}${kolom(d, 'wk')}</div>`).join('')}</div><p class="redup">Paling banyak ${I.PIKET_MAKS} guru dan ${I.PIKET_MAKS} WK sehari, sesuai tempat di sheet PIKET.</p>`
    : `<p class="redup">Guru piket tidak mengajar di hari itu. Petugas WK mengajar paling banyak sebagian hari, itu pun kalau terpaksa.</p><div class="ringkas-hari">${HARI.map((h, d) => `<b>${h}</b><span>${e(p.piket[d].guru.map(nama).join(', ') || 'Belum ada')}${p.piket[d].wk.length ? `<br><span class="redup">WK ${e(p.piket[d].wk.map(nama).join(', '))}</span>` : ''}</span>`).join('')}</div>`) + (masih.length ? `<ul class="butir gawat">${masih.map(c => `<li>${keGuru(c.t, c.teks)}</li>`).join('')}</ul><p class="redup">${U.mode === 'ubah' ? 'Jamnya digeser otomatis lewat tombol “Cari perbaikan”.' : 'Jamnya ditempatkan ulang saat jadwal disusun.'}</p>` : '') + lipat('piket', 'Ubah atau tambah petugas', 'Selesai mengubah') };
}
function lMgmp() {
  const p = P(), A = p.aturan.mgmp, ada = [...new Set(Object.keys(p.guru).filter(jamGuru).map(t => I.mapelUtama(p.guru[t].tugas)).filter(m => m && m !== 'BK'))], tanpa = ada.filter(m => !A.flat().includes(m));
  return { judul: 'Hari MGMP', awas: tanpa.length > 0, isi: (U.lipat.mgmp
    ? `<div class="mgmp">${[...new Set([...ada, ...A.flat()])].sort((a, b) => namaM(a) < namaM(b) ? -1 : 1).map(m => `<label class="isian">${e(namaM(m))}${pilihan(`data-mgmp="${e(m)}"`, A.findIndex(L => L.includes(m)), [...HARI.map((h, d) => [d, h]), [-1, 'Tidak ada']])}</label>`).join('')}</div>`
    : `<p class="redup">Di hari MGMP mapelnya, guru tidak mengajar. Kalau terpaksa, hanya jam&nbsp;1–\u20604.</p><div class="ringkas-hari">${HARI.map((h, d) => `<b>${h}</b><span>${e(A[d].map(namaM).join(', ') || 'Tidak ada')}</span>`).join('')}</div>${tanpa.length ? `<ul class="butir gawat"><li>Belum punya hari MGMP: ${e(tanpa.map(namaM).join(', '))}</li></ul>` : ''}`) + lipat('mgmp', 'Ubah hari MGMP', 'Selesai mengubah') };
}
const kataMapel = q => [q.dari > 1 || q.sampai < 10 ? `jam ${q.dari || 1}–${q.sampai || 10}` : '', q.tiga === 3 ? '3 jam berjajar' : q.tiga === 5 ? '5 jam jadi 3+2' : '', q.libur ? 'tidak mengajar sama sekali di hari MGMP' : ''].filter(Boolean).join(', ');
function lAturan() {
  const p = P(), A = p.aturan, khusus = Object.entries(A.mapel).map(([m, q]) => [m, kataMapel(q)]).filter(([, s]) => s), orang = Object.keys(p.guru).filter(t => jamGuru(t) && I.pribadi(A.guru[t])).sort(I.urutKode), M = U.lipat.mapel || 'PJOK', q = A.mapel[M] || {};
  const umum = (id, l, a, b) => `<label class="isian">${l}${pilihan(`data-umum="${id}"`, A[id], angka(a, b))}</label>`;
  return { judul: 'Aturan jam', isi: `${U.lipat.aturan ? `<div class="kotak"><h3>Semua guru</h3><div class="tiga">${umum('maks', 'Paling banyak sehari', 6, 10)}${umum('min', 'Paling sedikit sehari', 1, 6)}${umum('minTiga', 'Paling sedikit, mapel berjajar', 1, 6)}<label class="isian penuh">Pelajaran 4 jam${pilihan('data-umum="utuh"', A.utuh || 0, EMPAT)}</label></div></div>
    <div class="kotak"><h3>Per mapel</h3><div class="tiga"><label class="isian">Mapel${pilihan('data-mapelpilih', M, Object.keys(I.MAPEL).filter(m => I.grup(m) === m && m !== 'BK').map(m => [m, namaM(m)]))}</label><label class="isian">Dari jam${pilihan('data-am="dari"', q.dari || 1, angka(1, 10))}</label><label class="isian">Sampai jam${pilihan('data-am="sampai"', q.sampai || 10, angka(1, 10))}</label><label class="isian">Pecahan jam${pilihan('data-am="tiga"', q.tiga || 0, PECAH)}</label></div><label class="centang" style="margin-top:12px"><input type="checkbox" data-am="libur"${q.libur ? ' checked' : ''}><span>Hari MGMP libur penuh, jam 1–\u20604 pun tidak</span></label></div>`
    : `<ul class="butir"><li>Paling banyak ${A.maks} jam sehari. Paling sedikit ${A.min} jam, atau ${A.minTiga} jam untuk mapel yang jamnya berjajar tiga.</li><li>Pelajaran 4 jam dipecah 2+2${A.utuh ? '' : ', kalau terpaksa 2+1+1'}.</li>${khusus.map(([m, s]) => `<li>${e(namaM(m))}: ${e(s)}.</li>`).join('')}</ul>`}
    <h3 style="margin-top:22px">Aturan pribadi</h3><p class="redup" style="margin-top:4px">Berlaku untuk satu guru saja, di atas aturan mapelnya.</p>${orang.length ? `<ul class="butir">${orang.map(t => `<li><button data-aturan="${e(t)}">${e(nama(t))}</button><br>${e(ketAturan(t))}</li>`).join('')}</ul>` : ''}
    <button class="tambah" data-aksi="aturan-baru">${ik('tambah')}Tambah aturan pribadi</button>
    <details class="pergi"><summary>Yang selalu dijaga</summary><ul class="butir" style="margin:0 0 16px">${['bentrok', 'jam', 'kosong', 'ulang', 'potong'].map(id => `<li>${e(I.ATURAN.find(a => a[0] === id)[1])}.</li>`).join('')}<li>Jam seminggu dipecah 2+1, 2+2, atau 2+2+1, kecuali mapel yang berjajar tiga.</li></ul></details>` + lipat('aturan', 'Ubah aturan', 'Selesai mengubah') };
}
function lGeser() {
  return { judul: 'Yang boleh digeser', isi: `<p class="redup">Matikan hari atau tingkat yang jadwalnya harus tetap.</p><div class="deret"><div class="pil" role="group" aria-label="Hari yang boleh digeser">${HARI.map((h, d) => `<button data-bhari="${d}" aria-pressed="${!!(U.bhari >> d & 1)}" aria-label="${h}">${hari(d).slice(0, 3)}</button>`).join('')}</div><div class="pil" role="group" aria-label="Kelas yang boleh digeser">${TK.map(t => `<button data-btk="${t}" aria-pressed="${U.btk.includes(t)}">Kelas ${t}</button>`).join('')}</div></div>` };
}
export function gambarSusun() {
  const c = I.pracek(P()); $('#m-' + U.mode).checked = true; document.querySelectorAll('#tujuan input').forEach(x => { x.disabled = !!U.tim; });
  $('#langkah').innerHTML = (U.mode === 'nol' ? [lSemester(), lGuru(c), lPiket(), lMgmp(), lAturan()] : [lGuru(c), lPiket(), lMgmp(), lAturan(), lGeser()]).map((x, i) => `<section class="langkah"><span class="no${x.awas ? ' awas' : ''}" aria-hidden="true">${i + 1}</span><div class="isi"><h2>${x.judul}</h2>${x.isi}</div></section>`).join('');
  gambarJalan(c); $('#ambil').hidden = kosong() || !!U.tim;
  $('#ambil').innerHTML = `<h3>Unduh Excel</h3><p>Jadual, JAM, piket, MGMP, dan judul semester ditulis ke file Excel-nya. Sheet kelas dan guru ikut terisi.</p><p class="redup" style="margin-top:8px">${perluBuku() ? 'File Excel-nya sendiri tidak ditaruh di web. Pilih dulu file .xls jadwalnya di perangkat ini, lalu hasilnya langsung terunduh.' : !K.claude ? 'Tersimpan sebagai .xls.' : K.unduhan === null ? 'Pengunjung dari luar tidak bisa mengunduh. Minta filenya ke pemilik halaman ini.' : 'Tersimpan sebagai ZIP berisi file .xls.'}</p>${K.claude && K.unduhan === null ? '' : `<div class="deret"><button class="tb" data-aksi="unduh">${ik('unduh')}<span>${perluBuku() ? 'Pilih file Excel' : 'Unduh Excel'}</span></button></div>`}${kotakGithub()}`;
  if (!matchMedia('(pointer:coarse)').matches) siapkanMesin().catch(() => { });      // di HP mesinnya (6 MB) baru diambil saat tombol Susun ditekan
}

// ---------- menjalankan ----------
const waktu = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, detikJalan = () => (performance.now() - U.t0) / 1000;
function kotakAngka(H) {
  const p = P(), total = p.beban.reduce((n, b) => n + b[2], 0), c = H.cek, k = (n, s, kls = '') => `<div class="${kls}"><b>${ribu(n)}</b>${s}</div>`;
  return `<div class="angka">${k(total - H.rinci.kurang, `dari ${ribu(total)} jam terpasang`)}${k(c.salah, 'pelanggaran', c.salah ? 'gawat' : 'bagus')}${k(c.catatan, H.mode === 'ubah' ? `catatan, semula ${ribu(K.cek.catatan)}` : 'catatan')}${H.mode === 'nol' ? `<div><b>${waktu(H.lama)}</b>lama menyusun</div>` : k(H.beda, 'jam berubah')}</div>`;
}
const lukis = H => { const cv = $('#pita-hasil'); if (!cv) return; const p = P(); if (!H) return pita(cv, p, U.mode === 'nol' ? I.kosongkan(p) : p.grid, { label: false }); const b = H.mode === 'ubah' && H.beda ? new Set(I.beda(p, p.grid, H.grid).map(x => x.slice(0, 3).join())) : null; pita(cv, p, H.grid, { label: false, nyala: b && ((t, d, j, k) => b.has([d, j, k].join())) }); };
const semuaBebas = () => U.bhari === 31 && U.btk.length === TK.length;
export function gambarJalan(c = I.pracek(P())) {
  const el = $('#jalan'), H = U.hasil, nol = U.mode === 'nol', kanvas = `<canvas class="pita${H && !H.dilihat ? ' tenun' : ''}" id="pita-hasil" role="img" aria-label="Pita jadwal hasil susunan"></canvas>`; if (H) H.dilihat = true;
  if (U.tim) el.innerHTML = `<h2>Sedang menyusun</h2>${kanvas}<p id="tahap" role="status"></p><div class="laju"><i></i></div>${U.mustahil ? `<p class="soal buruk">${semuaBebas() ? 'Aturannya pasti tidak bisa terpenuhi semua sekaligus.' : 'Dengan hari dan kelas yang boleh digeser sekarang, aturannya pasti tidak bisa terpenuhi semua.'} Yang dicari sekarang jadwal yang paling mendekati.</p>` : ''}${H ? kotakAngka(H) : ''}<button class="tb garis" data-aksi="henti">${H ? 'Berhenti dan pakai hasil ini' : 'Batalkan'}</button><p class="redup">Biarkan halaman ini terbuka sampai selesai.</p>`;
  else if (H?.selesai) {
    const kunci = (a, x) => [a.id, x.t, x.sel[0]?.[a.id === 'pecah' ? 2 : 0]].join(), dulu = new Set(K.cek.daftar.flatMap(a => a.kasus.map(x => kunci(a, x)))), baru = (a, x) => H.mode === 'ubah' && a.jenis === 'catatan' && !dulu.has(kunci(a, x)) ? '<b>Baru:</b> ' : '';
    const isi = (j, buka) => H.cek.daftar.filter(a => a.jenis === j && a.kasus.length).map(a => `<details class="lipat"${buka ? ' open' : ''}><summary>${e(a.judul)} (${a.kasus.length})</summary><ul class="butir">${a.kasus.slice(0, 40).map(x => `<li>${baru(a, x)}${e(x.teks)}</li>`).join('')}</ul></details>`).join(''), ada = H.mode === 'nol' || H.beda;
    el.innerHTML = `<h2 tabindex="-1">${!ada ? 'Tidak ada yang perlu diubah' : !H.cek.salah ? 'Jadwalnya sudah jadi' : H.rinci.kurang ? `${ribu(H.rinci.kurang)} jam belum dapat tempat` : `Masih ada ${ribu(H.cek.salah)} pelanggaran`}</h2>${kanvas}${kotakAngka(H)}
    ${ada && H.cek.salah ? `<p>${U.mustahil ? `Ini yang paling mendekati, karena aturannya pasti tidak bisa terpenuhi semua sekaligus. ${semuaBebas() ? '' : 'Izinkan lebih banyak hari atau kelas digeser, atau '}${semuaBebas() ? 'L' : 'l'}onggarkan piket atau aturan guru yang disebut di bawah, lalu cari lagi.` : H.mode === 'ubah' ? 'Coba waktu yang lebih lama, izinkan lebih banyak hari digeser, atau pilih “Mulai dari jadual kosong”.' : 'Coba waktu yang lebih lama, atau longgarkan aturan guru yang disebut di bawah.'}</p>` : ''}
    ${ada ? '<button class="tb utama" data-aksi="pakai">Pakai jadwal ini</button>' : ''}<button class="tb garis" data-aksi="buang-hasil">${ada ? 'Buang hasilnya' : 'Tutup'}</button><div>${isi('wajib', true)}${isi('catatan', false)}</div>`;
  } else {
    const henti = nol && c.mati.length > 0, aman = !nol && !kosong() && !K.cek.salah, mati = `<ul class="butir gawat">${c.mati.slice(0, 10).map(x => `<li>${keGuru(x.t, x.teks)}</li>`).join('')}</ul>`;
    el.innerHTML = `<h2>${henti ? 'Belum bisa disusun' : nol ? 'Siap disusun' : aman ? 'Jadwalnya sudah sesuai aturan' : 'Siap diperbaiki'}</h2>${kanvas}${U.galat ? `<p class="soal buruk" >${e(U.galat)}</p>` : ''}
    ${henti ? `<p>Dengan data sekarang ini pasti tidak bisa terpenuhi. Betulkan dulu:</p>${mati}` : `<p>${nol ? `${ribu(P().beban.reduce((n, b) => n + b[2], 0))} jam pelajaran akan ditempatkan dari awal.${kosong() ? '' : ' Jadwal yang sekarang baru tergantikan setelah hasilnya dipakai.'}` : aman ? `Yang digeser hanya jam yang melanggar aturan, jadi sekarang tidak ada yang perlu dicari. Kalau ada guru, piket, atau aturan yang berganti, ubah dulu di langkah-langkahnya.${K.cek.catatan ? `</p><p>${ribu(K.cek.catatan)} catatan yang ada dibiarkan. Kalau ada yang tidak boleh terjadi, jadikan aturan dulu, misalnya “Harus 2+2” di Aturan pribadi.` : ''}` : `${ribu(K.cek.salah)} pelanggaran akan dicarikan jalan keluarnya dengan geseran sesedikit mungkin.`}</p>${c.mati.length ? `<p>Tetapi yang ini pasti tidak bisa terpenuhi sebelum datanya dibetulkan:</p>${mati}` : ''}`}
    ${aman ? '' : `<div><p class="redup" style="margin-bottom:8px">Lama mencari</p><div class="pil" role="group" aria-label="Lama mencari">${[[60, '1 menit'], [180, '3 menit'], [600, '10 menit']].map(([s, t]) => `<button data-lama="${s}" aria-pressed="${U.lama === s}">${t}</button>`).join('')}</div></div>`}
    <button class="tb utama" data-aksi="susun"${henti || aman ? ' disabled' : ''}>${nol ? 'Susun jadwal' : 'Cari perbaikan'}</button>`;
  }
  lukis(H); detak();
}
function detak() { const i = $('#jalan .laju i'); if (!i || !U.tim) return; const s = detikJalan(); i.style.width = Math.min(100, s / U.lama * 100) + '%'; const t = `${U.tahap}, ${waktu(s)} dari ${waktu(U.lama)}`; $('#tahap').textContent = t; }

let jam = 0, layar = null;
function berhenti() { clearInterval(jam); U.tim = null; layar?.release?.().catch(() => { }); layar = null; }
export function mulai() {
  const p = P(), mode = U.mode, kelas = U.btk.length === 3 ? null : p.kelas.flatMap((n, k) => U.btk.includes(I.tingkat(n)) ? [k] : []);
  U.hasil = null; U.mustahil = false; U.galat = ''; U.t0 = performance.now(); U.tahap = 'Menyiapkan mesin';
  const terima = d => { U.hasil = { mode, grid: d.grid, rinci: d.rinci, cek: I.periksa(p, d.grid), beda: I.beda(p, p.grid, d.grid).length, lama: detikJalan(), dilihat: !!U.hasil }; }, tampil = () => { if (U.rute === 'susun') gambarSusun(); };
  U.tim = susunTim({ p, mode, detik: U.lama, hari: U.bhari, kelas, saatBaik: d => { terima(d); if (U.rute === 'susun') gambarJalan(); }, saatTahap: t => { U.tahap = t; detak(); }, saatMustahil: () => { U.mustahil = true; if (U.rute === 'susun') gambarJalan(); },
    saatGagal: g => { berhenti(); U.galat = `Penyusun tidak bisa berjalan di browser ini. ${g}`; tampil(); },
    saatSelesai: (_, sebab) => {
      berhenti(); if (U.hasil) U.hasil.selesai = true; else U.galat = sebab === 'dihentikan' ? '' : sebab === 'mustahil' ? 'Dengan aturan sekarang tidak ada jadwal yang memenuhi semuanya. Longgarkan aturan guru yang jamnya paling padat.' : 'Belum ketemu dalam waktu ini. Coba lagi dengan waktu yang lebih lama.';
      tampil(); if (U.rute === 'susun') { if (U.hasil || U.galat) { const h = $('#jalan h2'); h.focus?.({ preventScroll: true }); h.scrollIntoView({ block: 'center', behavior: 'smooth' }); } } else if (U.hasil) beri('Penyusunan selesai. Lihat hasilnya di menu Susun.', 12000);
    } });
  navigator.wakeLock?.request('screen').then(x => { if (U.tim) layar = x; else x.release(); }).catch(() => { });
  jam = setInterval(detak, 500); gambarSusun();
}
K.saatUbah = () => { if (U.tim) { const t = U.tim; U.hasil = null; t.hentikan(); U.galat = ''; beri('Penyusunan dihentikan karena datanya berubah.'); } U.hasil = null; };
export function pakaiHasil() { const H = U.hasil, n = ubah(p => { p.grid = H.grid; }, { tandaBaru: H.mode === 'ubah' }); U.hasil = null; U.sel = U.sorot = U.tukar = null; beri(H.mode === 'ubah' ? `Jadwal baru dipakai, ${ribu(n)} jam berubah.` : 'Jadwal baru dipakai. Periksa di sini, lalu unduh Excel-nya.', 8000); }

// ---------- isian di langkah ----------
export function isiSusun(el) {
  const s = el.dataset, dulu = new Set(I.pracek(P()).mati.map(x => x.teks));
  if (s.piket) { const [d, j] = s.piket.split(','), L = [...document.querySelectorAll(`[data-piket^="${d},${j},"]`)].map(x => x.value).filter(Boolean); U.tambahPiket = null; ubah(p => { p.piket[d][j] = [...new Set(L)]; }); }
  else if (s.mgmp) { const m = s.mgmp, v = +el.value; ubah(p => { const A = p.aturan.mgmp, lama = A.findIndex(L => L.includes(m)); p.aturan.mgmp = A.map((L, d) => [...L.filter(x => x !== m), ...(d === v ? [m] : [])]); for (const d of new Set([lama, v])) if (d >= 0) p.mgmp[d] = I.tulisMgmp(p.aturan.mgmp[d]); }); }
  else if (s.umum) ubah(p => { p.aturan[s.umum] = +el.value; });
  else if (s.mapelpilih !== undefined) U.lipat.mapel = el.value;
  else if (s.am) { const m = U.lipat.mapel || 'PJOK'; ubah(p => { const q = { ...p.aturan.mapel[m], [s.am]: s.am === 'libur' ? el.checked : +el.value }; if ((q.dari || 1) > (q.sampai || 10)) q[s.am === 'dari' ? 'sampai' : 'dari'] = +el.value; if (q.dari === 1) delete q.dari; if (q.sampai === 10) delete q.sampai; if (!q.tiga) delete q.tiga; if (!q.libur) delete q.libur; if (Object.keys(q).length) p.aturan.mapel[m] = q; else delete p.aturan.mapel[m]; }); }
  else return; gambarSusun(); const baru = I.pracek(P()).mati.map(x => x.teks).filter(x => !dulu.has(x)); if (baru.length) beri(`${baru.slice(0, 2).join(' ')} Pilih orang lain atau longgarkan aturannya.`, 10000);      // langsung diberi tahu kalau perubahan ini mustahil dipenuhi
}

// ---------- buka file ----------
export async function bukaFile(f) {
  U.galatFile = '';
  try {
    const byte = await byteXls(f), p = B.bacaBuku(new Xls(byte)), { aturan, ganti } = I.pasangAturan(P(), p); p.aturan = aturan;
    simpanUrung(); K.saatUbah(); U.baru = new Set(); U.sel = U.sorot = U.tukar = null; U.ganti = ganti; U.galat = '';
    pakai({ v: 1, nama: f.name, p, buku: byte }); tandai(); U.mode = K.cek.salah > 25 ? 'nol' : 'ubah'; gambarSusun(); kepalaSusun();
    beri(kosong() ? `${f.name} dibuka. Jadualnya masih kosong, jadi disusun dari awal.` : K.cek.salah ? `${f.name} dibuka. Ada ${ribu(K.cek.salah)} pelanggaran aturan di jadualnya.` : `${f.name} dibuka. Jadualnya memenuhi semua aturan wajib.`, 8000);
  } catch (g) { U.galatFile = `${f.name} tidak bisa dibuka. ${g.message}`; gambarSusun(); }
}
