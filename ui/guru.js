// Menu Guru: daftar kode, dan lembar ubah untuk nama, mapel, jam per kelas, hari, dan pergantian guru.
import * as I from '../mesin/inti.js?v=37b2fbbf';
import { $, $$, e, ik, ribu, K, U, P, HARI, TK, dua, pendek, fam, jamGuru, kodeKosong, cocokGuru, namaMapel, kelasTk, lebarTk, ubah, beri } from './dasar.js?v=37b2fbbf';
import { bukuGuru } from './cari.js?v=37b2fbbf';
import { ketAturan, formWaktu, aturWaktu, takMuat } from './aturan.js?v=37b2fbbf';

export function kepalaGuru() {
  const p = P(), n = Object.keys(p.guru).filter(jamGuru).length;
  $('#judul').innerHTML = `<h1>Guru</h1><p>${n} guru mengajar ${ribu(p.beban.reduce((s, b) => s + b[2], 0))} jam seminggu. Pilih nama untuk mengganti orang, mapel, jam, atau harinya.</p>`;
}
export function gambarGuru() {
  const p = P(), q = U.qa.trim(), aktif = Object.keys(p.guru).filter(t => jamGuru(t) && cocokGuru(t, p.guru[t], q)).sort(I.urutKode), kos = kodeKosong().filter(t => cocokGuru(t, p.guru[t], q)), L = T => T.map(t => [t, p.guru[t]]);
  $('#isi-guru').innerHTML = (aktif.length ? bukuGuru(L(aktif), 'data-ubahguru', { ekor: t => `${jamGuru(t)} jam`, ket: t => ketAturan(t) }) : '')
    + (kos.length ? `<h2 class="anak">Kode tanpa jam mengajar</h2><p class="redup" style="max-width:62ch">Bisa dipakai untuk guru baru: pilih, isi nama dan mapelnya, lalu isi jamnya.</p>${bukuGuru(L(kos), 'data-ubahguru')}` : '')
    || `<p style="margin-top:24px">Tidak ada guru yang cocok dengan “${e(U.qa)}”.</p>`;
}

// ---------- lembar ubah ----------
let R = null;                                              // rancangan yang sedang diisi
const slot = () => P().hari.reduce((n, h) => n + h.jam, 0);
export function bukaGuru(t) {
  const p = P(), g = p.guru[t] || { nama: '', tugas: '', bk: false }, jam = {}; for (const [x, k, h] of p.beban) if (x === t) jam[k] = h;
  R = { t, nama: g.nama, tugas: g.tugas, asal: g.nama, jam, a: structuredClone(p.aturan.guru[t] || I.polos()), bawa: false }; tampilLembar();
}
function tampilLembar() { lembar(); const D = $('#dlg'); if (!D.open) D.showModal(); D.scrollTop = 0; }
export const drafGuru = () => R;
export function pulihGuru(r) { R = r; tampilLembar(); }
const rancang = () => { const p = structuredClone(P()); terapkan(p); return p; };      // data seandainya rancangan ini disimpan
const bk = () => /bimbingan/i.test(R.tugas), gantiOrang = () => R.asal && R.nama.trim() && I.orang(R.nama) !== I.orang(R.asal);
function terapkan(p) {
  const { t } = R, nama = I.rapi(R.nama); p.beban = p.beban.filter(b => b[0] !== t); for (const [k, h] of Object.entries(R.jam)) if (h && nama && (!bk() || I.tingkat(p.kelas[k]) === 'X')) p.beban.push([t, +k, bk() ? 1 : h]);      // BK: 1 jam per kelas, hanya kelas X
  p.beban.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (nama) p.guru[t] = { nama, tugas: I.rapi(R.tugas), bk: bk() }; else delete p.guru[t];
  p.aturan.guru[t] = gantiOrang() && !R.bawa ? I.polos() : structuredClone(R.a);
}
function lembar() {
  const p = P(), { t } = R, lain = Object.keys(p.guru).filter(x => x !== t && !['1', '6', '7'].includes(x)).sort(I.urutKode), n = Object.values(R.jam).reduce((a, b) => a + b, 0);
  $('#dlg').innerHTML = `<form method="dialog" id="f-guru"><div class="pala"><span class="no ${fam(I.mapelGuru(R.tugas)[0])}">${e(dua(t))}</span><h2 id="dlg-judul">${R.asal ? 'Ubah guru' : 'Isi guru baru'}</h2><button class="tutup" type="button" data-aksi="tutup-dlg" aria-label="Tutup">${ik('tutup')}</button></div>
  <label class="isian">Nama lengkap dan gelar<input id="g-nama" autocomplete="off" value="${e(R.nama)}"></label>
  <label class="isian">Mata pelajaran<input id="g-tugas" autocomplete="off" list="daftar-mapel" value="${e(R.tugas)}"><small id="g-kenal"></small></label><datalist id="daftar-mapel">${Object.values(I.MAPEL).map(m => `<option value="${e(m)}">`).join('')}</datalist>
  <div id="g-bawa"></div>
  <fieldset><legend>Jam per kelas <span class="redup" id="g-total"></span></legend><div class="jam-kelas" style="--n:${lebarTk()}"><div aria-hidden="true"><span></span>${TK.map(kelasTk).sort((a, b) => b.length - a.length)[0].map(([h]) => `<span class="huruf">${e(h)}</span>`).join('')}</div>${TK.map(tk => `<div><b class="kuat-${tk}">${tk}</b>${kelasTk(tk).map(([h, k]) => `<input class="${tk}" inputmode="numeric" maxlength="1" autocomplete="off" data-jk="${k}" value="${R.jam[k] || ''}" placeholder="·" aria-label="Jam di ${tk}-${e(h)}">`).join('')}</div>`).join('')}</div><div id="g-kelas"></div></fieldset>
  <fieldset><legend>Aturan pribadi</legend><div id="g-waktu"></div></fieldset>
  ${R.asal && n ? `<details class="pergi" id="g-pergi"><summary>Guru ini mutasi atau pensiun?</summary><div><p>Kalau penggantinya memakai kode ${e(dua(t))} juga, cukup ganti nama di atas. Kalau jamnya diambil guru lain, pilih gurunya. Letak jam di jadual ikut dialihkan.</p><label class="isian">Jam diambil oleh<select id="g-oleh"><option value="">Pilih guru</option>${lain.map(x => `<option value="${e(x)}">${e(dua(x))} ${e(pendek(x))} (${jamGuru(x)} jam)</option>`).join('')}</select></label><button class="tb garis" type="button" data-aksi="alihkan">Alihkan ${n} jam</button></div></details>` : ''}
  <div class="kaki"><button class="tb polos" type="button" data-aksi="tutup-dlg">Batal</button><button class="tb" type="submit">Simpan</button></div></form>`;
  isiLembar();
}
/** Bagian lembar yang ikut berubah saat diisi. */
function isiLembar() {
  const p = rancang(), { t } = R, M = I.mapelGuru(R.tugas), dm = p.guru[t] ? I.hariMgmp(p, t) : -1, S = slot(), jumlah = p.kelas.map(() => 0); for (const [, k, h] of p.beban) jumlah[k] += h;
  $('#g-kenal').textContent = !R.tugas.trim() ? '' : M.length ? `Dikenali sebagai ${namaMapel(M)}${dm >= 0 ? `, MGMP hari ${HARI[dm]}` : ''}.` : 'Mapel ini belum dikenal, jadi tidak ada aturan mapel yang dipasang.';
  $('#g-bawa').innerHTML = gantiOrang() && I.pribadi(R.a) ? `<label class="centang"><input type="checkbox" id="g-bawa-c"${R.bawa ? ' checked' : ''}><span>Pakai juga aturan pribadi ${e(R.asal.split(',')[0])}. Kalau tidak dicentang, guru baru mengikuti aturan mapelnya.</span></label>` : '';
  $('#g-total').textContent = `${Object.values(R.jam).reduce((a, b) => a + b, 0)} jam seminggu`;
  const beda = jumlah.map((n, k) => [n, k]).filter(([n]) => n !== S); $$('[data-jk]').forEach(x => { x.classList.toggle('awas', jumlah[x.dataset.jk] !== S); x.disabled = bk() && I.tingkat(p.kelas[x.dataset.jk]) !== 'X'; });
  $('#g-kelas').innerHTML = beda.length ? `<p class="soal buruk">${beda.slice(0, 6).map(([n, k]) => `${e(p.kelas[k])} ${n < S ? `kurang ${S - n}` : `lebih ${n - S}`} jam`).join(', ')}${beda.length > 6 ? `, dan ${beda.length - 6} kelas lagi` : ''}. Tiap kelas ${S} jam seminggu.</p>` : '';
  $('#g-waktu').innerHTML = p.guru[t] ? formWaktu(p, t) + takMuat(p, t) : '<p class="redup">Isi dulu namanya.</p>';
}
export function isiGuru(el) {                              // dipanggil saat ada isian yang berubah
  if (el.id === 'g-nama') R.nama = el.value; else if (el.id === 'g-tugas') R.tugas = el.value; else if (el.id === 'g-bawa-c') { R.bawa = el.checked; } else if (el.dataset.jk) { const v = +el.value.replace(/\D/g, '') || 0; if (v) R.jam[el.dataset.jk] = v; else delete R.jam[el.dataset.jk]; if (el.value && !v) el.value = ''; }
  else if (el.dataset.w) { lepasLama(); R.a = aturWaktu(rancang(), R.t, R.a, el); } else return;
  isiLembar(); if (el.dataset.w) $(`#g-waktu [data-w="${el.dataset.w}"]`)?.focus({ preventScroll: true });
}
const lepasLama = () => { if (gantiOrang() && !R.bawa) { R.a = I.polos(); R.asal = R.nama; } };      // mengatur sendiri berarti aturan ini milik orang baru
export function simpanGuru() {
  if (!I.rapi(R.nama) && Object.keys(R.jam).length) { beri('Isi dulu namanya, atau kosongkan jamnya.'); return false; }
  const dulu = P().guru[R.t]?.nama; ubah(terapkan); beri(!I.rapi(R.nama) ? `Kode ${dua(R.t)} dikosongkan.` : gantiOrang() && dulu ? `Kode ${dua(R.t)} sekarang ${I.rapi(R.nama).split(',')[0]}.` : `Data ${dua(R.t)} ${I.rapi(R.nama).split(',')[0]} tersimpan.`); $('#dlg').close(); return true;
}
export function alihkan() {
  const ke = $('#g-oleh').value, { t } = R; if (!ke) { beri('Pilih dulu guru yang mengambil jamnya.'); return; }
  const n = jamGuru(t), dari = pendek(t), piket = HARI.filter((_, d) => P().piket[d].guru.includes(t) || P().piket[d].wk.includes(t)); ubah(p => {
    for (const b of p.beban.filter(b => b[0] === t)) { const ada = p.beban.find(x => x[0] === ke && x[1] === b[1]); if (ada) { ada[2] += b[2]; b[2] = 0; } else b[0] = ke; }
    p.beban = p.beban.filter(b => b[2]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); p.grid = p.grid.map(h => h.map(b => b.map(x => x === t ? ke : x))); p.piket.forEach(q => { for (const j of ['guru', 'wk']) q[j] = q[j].filter(x => x !== t); });
  }, { tandaBaru: true });
  $('#dlg').close(); const s = K.cek.salah; beri(`${n} jam ${dari} dialihkan ke ${pendek(ke)}.${piket.length ? ` Piketnya hari ${piket.join(' dan ')} belum ada penggantinya.` : ''}${s ? ` Ada ${ribu(s)} pelanggaran, perbaiki lewat menu Susun.` : ''}`, 9000);
}
