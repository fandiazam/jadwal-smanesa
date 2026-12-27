// Menu Cari: halaman utama (kotak cari, pita, papan kelas, daftar guru) dan jadwal seminggu satu guru atau satu kelas.
import * as I from '../mesin/inti.js?v=f0e087b3';
import { $, e, ik, U, P, HARI, TK, dua, hari, hariIni, pendek, sapaan, fam, famGuru, mapelDi, namaMapel, kelasTk, lebarTk, cocokGuru } from './dasar.js?v=f0e087b3';
import { pita } from './pita.js?v=f0e087b3';

const rangkum = L => { const h = []; for (const j of [...L].sort((a, b) => a - b)) { const x = h[h.length - 1]; if (x && x[1] === j - 1) x[1] = j; else h.push([j, j]); } return h.map(([a, b]) => a === b ? a : `${a}–${b}`).join(', '); };
const kapan = o => Object.entries(o).map(([d, L]) => `${HARI[d]} ${rangkum(L)}`).join(', ');
const total = o => Object.values(o).flat().length;
/** Jam tiap pasangan guru-kelas yang lolos saringan: Map "t|k" -> {hari: [jam]} */
function kumpul(saring) { const h = new Map(); P().grid.forEach((g, d) => g.forEach((b, j) => b.forEach((t, k) => { if (!t || !saring(t, k)) return; const c = t + '|' + k; if (!h.has(c)) h.set(c, {}); (h.get(c)[d] ??= []).push(j + 1); }))); return h; }

export function kepalaCari() {
  const R = U.pilih, p = P(); if (!R) { $('#judul').innerHTML = ''; return; }      // halaman utama punya judul sendiri di samping pita
  const balik = `<button class="balik" data-aksi="balik">${ik('balik')}Kembali ke pencarian</button>`;
  if (R.j === 'guru') {
    const g = p.guru[R.id], B = kumpul(t => t === R.id), n = [...B.values()].reduce((s, o) => s + total(o), 0), [nama, ...gelar] = g.nama.split(','), tugas = []; p.piket.forEach((q, d) => { if (q.guru.includes(R.id)) tugas.push(`guru piket hari ${HARI[d]}`); if (q.wk.includes(R.id)) tugas.push(`piket WK hari ${HARI[d]}`); });
    $('#judul').innerHTML = `${balik}<h1>${e(nama)}</h1><p>${gelar.length ? `${e(gelar.join(',').trim())}<br>` : ''}Kode ${e(dua(R.id))}, ${e(namaMapel(I.mapelGuru(g.tugas)) || g.tugas)}. ${n ? `${n} jam seminggu di ${B.size} kelas` : 'Belum ada jam mengajar'}${tugas.length ? `, ${e(tugas.join(', '))}` : ''}.</p>${n ? `<button class="taut" data-kodejadual="${e(R.id)}">Lihat di tabel jadual</button>` : ''}`;
  } else {
    const nama = p.kelas[R.id], B = kumpul((_, k) => k === R.id), n = [...B.values()].reduce((s, o) => s + total(o), 0);
    $('#judul').innerHTML = `${balik}<h1>Kelas ${e(nama)}</h1><p>${n ? `${n} jam seminggu, ${B.size} guru.` : 'Jadwalnya masih kosong.'}</p>`;
  }
}
export function gambarCari() {
  $('#muka').hidden = !!U.pilih;
  if (U.pilih) { $('#isi-cari').innerHTML = (U.pilih.j === 'guru' ? jadwalGuru(U.pilih.id) : jadwalKelas(U.pilih.id)) + `<button class="tb garis" data-aksi="balik" style="margin-top:32px">${ik('balik')}Kembali ke pencarian</button>`; return; }
  if ($('#q').value !== U.q) $('#q').value = U.q; daftarCari(); const cv = $('#pita'), p = P(); cv.setAttribute('aria-label', `Pita warna: jadwal seminggu ${p.kelas.length} kelas, merah muda kelas X, ungu kelas XI, hijau kelas XII`); cv.classList.toggle('tenun', !U.ditenun); U.ditenun = true; pita(cv, p, p.grid);      // ditenun sekali, saat halaman pertama dibuka
}

/** Daftar guru seperti buku: dikelompokkan per mapel. ekor(t) -> teks di kanan, ket(t) -> baris kecil di bawah nama. */
export function bukuGuru(L, atribut, { ekor = () => '', ket = () => '' } = {}) {
  const M = new Map(); for (const [t, g] of L) { const m = I.mapelGuru(g?.tugas || '')[0], n = m ? I.MAPEL[m] : g?.tugas || 'Belum ada mapel'; if (!M.has(n)) M.set(n, [m, []]); M.get(n)[1].push([t, g]); }
  return `<div class="buku">${[...M].map(([n, [m, G]]) => `<section class="${fam(m)}"><h3>${e(n)}</h3><ul>${G.map(([t, g]) => { const lain = I.mapelGuru(g?.tugas || '').slice(1), s = [lain.length ? `juga ${namaMapel(lain)}` : '', ket(t)].filter(Boolean).join('; '), k = ekor(t); return `<li><button ${atribut}="${e(t)}"><span class="no">${e(dua(t))}</span><span><b>${e(g ? pendek(t) : 'Kode kosong')}</b>${s ? `<small>${e(s)}</small>` : ''}</span>${k ? `<em>${e(k)}</em>` : ''}</button></li>`; }).join('')}</ul></section>`).join('')}</div>`;
}
export function daftarCari() {
  const p = P(), q = U.q.trim(), n = q.toUpperCase().replace(/[\s-]/g, ''), aktif = new Set(p.beban.map(b => b[0]));
  const kls = p.kelas.map((k, i) => [k, i]).filter(([k]) => !q || k.replace('-', '').startsWith(n)).sort((a, b) => (I.tingkat(b[0]) === n) - (I.tingkat(a[0]) === n) || a[1] - b[1]);      // “xi” mendahulukan kelas XI, lalu X-I dan XII
  const guru = Object.entries(p.guru).filter(([t, g]) => aktif.has(t) && cocokGuru(t, g, q)).sort((a, b) => I.urutKode(a[0], b[0]));
  let h = '';
  if (kls.length === p.kelas.length) h += `<div class="papan" style="--n:${lebarTk()}" role="group" aria-label="Pilih kelas">${TK.map(tk => `<div><b class="kuat-${tk}">${tk}</b><span>${kelasTk(tk).map(([h, k]) => `<button class="${tk}" data-kelas="${k}" aria-label="Kelas ${tk}-${e(h)}">${e(h)}</button>`).join('')}</span></div>`).join('')}</div>`;
  else if (kls.length) h += `<div class="kelas-cocok">${kls.map(([k, i]) => `<button class="${I.tingkat(k)}" data-kelas="${i}">${e(k)}</button>`).join('')}</div>`;
  if (guru.length) h += `<h2>${q ? `${guru.length} guru` : 'Guru'}</h2>${bukuGuru(guru, 'data-guru')}`;
  $('#isi-cari').innerHTML = h || `<h2>Tidak ada yang cocok dengan “${e(q)}”</h2><p class="redup" style="margin-top:8px">Coba sebagian namanya, kodenya, nama mapel, atau kelas seperti XI-E.</p>`;
}

/** Tabel seminggu. sel(d, j) -> {id, k, h} atau null; catatan(d) -> teks kecil di bawah nama hari; penuh(d) -> teks untuk hari tanpa jam. */
function tabel(sel, catatan, penuh = () => '') {
  const p = P(), maks = Math.max(...p.hari.map(h => h.jam)), kini = hariIni(), tutup = p.hari.map(() => 0), potong = j => p.hari.some(h => h.jeda[j]);
  const hampa = p.hari.map((h, d) => { for (let j = 1; j <= h.jam; j++) if (sel(d, j)) return false; return true; });
  let t = `<table class="minggu"><colgroup><col>${p.hari.map(() => '<col>').join('')}</colgroup><thead><tr><th><span class="kabur">Jam</span></th>${p.hari.map((h, d) => `<th scope="col"${d === kini ? ' class="kini"' : ''}>${hari(d)}<small>${e(catatan(d))}</small></th>`).join('')}</tr></thead><tbody>`;
  for (let j = 1; j <= maks; j++) {
    t += `<tr><th scope="row">${j}</th>` + p.hari.map((h, d) => {
      if (tutup[d]) { tutup[d]--; return ''; } if (j > h.jam) return '<td style="background:none"></td>';
      const s = sel(d, j); let n = 1; const lanjut = f => { while (j + n <= h.jam && !potong(j + n - 1) && f(j + n)) n++; tutup[d] = n - 1; return n > 1 ? ` rowspan="${n}"` : ''; };
      if (s) return `<td class="isi ${s.k || ''}"${lanjut(x => sel(d, x)?.id === s.id)}>${s.h}</td>`;
      const w = hampa[d] && penuh(d); return w ? `<td class="libur"${lanjut(() => true)}>${j === 1 ? `<span>${e(w)}</span>` : ''}</td>` : '<td></td>';
    }).join('') + '</tr>';
    const jeda = p.hari.map(h => h.jeda[j]).find(Boolean); if (jeda && j < maks) t += `<tr class="jeda"><td colspan="${p.hari.length + 1}"><span>${e(jeda.charAt(0) + jeda.slice(1).toLowerCase())}</span></td></tr>`;
  }
  return t + '</tbody></table>';
}
function jadwalGuru(t) {
  const p = P(), di = p.grid.map(h => h.map(b => b.flatMap((v, k) => v === t ? [k] : []))), B = [...kumpul(v => v === t)].map(([c, o]) => [+c.split('|')[1], o]).sort((a, b) => a[0] - b[0]), banyak = I.mapelGuru(p.guru[t].tugas).length > 1, dm = I.hariMgmp(p, t);
  const s = tabel((d, j) => { const Q = di[d][j - 1]; if (!Q.length) return null; const k = Q[0]; return { id: Q.join(), k: Q.length > 1 ? 'bentrok' : '', h: `<button class="${I.tingkat(p.kelas[k])}" data-kelas="${k}" aria-label="Kelas ${e(Q.map(x => p.kelas[x]).join(' dan '))}, ${HARI[d]} jam ${j}"><b>${e(Q.map(x => p.kelas[x]).join(' '))}</b>${banyak ? `<small>${e(mapelDi(t, k).join('/'))}</small>` : ''}</button>` }; },
    d => { const n = di[d].flat().length; return n ? `${n} jam` : ''; }, d => p.piket[d].guru.includes(t) ? 'Guru piket' : d === dm ? 'MGMP' : p.piket[d].wk.includes(t) ? 'Piket WK' : 'Tidak ada jam');
  return s + (B.length ? `<h2 class="anak">Per kelas</h2><ul class="rinci">${B.map(([k, o]) => `<li><button data-kelas="${k}"><span class="no ${I.tingkat(p.kelas[k])}">${e(p.kelas[k])}</span><span><b>${e(kapan(o))}</b><small>${e(namaMapel(mapelDi(t, k)) || p.guru[t].tugas)}, ${total(o)} jam</small></span></button></li>`).join('')}</ul>` : '');
}
function jadwalKelas(k) {
  const p = P(), B = [...kumpul((_, x) => x === k)].map(([c, o]) => [c.split('|')[0], o]).sort((a, b) => I.urutKode(a[0], b[0]));
  const s = tabel((d, j) => { const t = p.grid[d][j - 1][k]; if (!t) return null; const m = mapelDi(t, k); return { id: t, h: `<button class="${fam(m[0])}" data-guru="${e(t)}" aria-label="${e(namaMapel(m))}, ${e(pendek(t))}, ${HARI[d]} jam ${j}"><b>${e(m.join('/') || dua(t))}</b><small class="nm">${e(sapaan(t))}</small><small class="kd">${e(dua(t))}</small></button>` }; }, () => '', () => 'Masih kosong');
  return s + (B.length ? `<h2 class="anak">Guru di kelas ini</h2><ul class="rinci">${B.map(([t, o]) => `<li><button data-guru="${e(t)}"><span class="no ${fam(mapelDi(t, k)[0])}">${e(dua(t))}</span><span><b>${e(pendek(t))}</b><small>${e(namaMapel(mapelDi(t, k)) || p.guru[t]?.tugas || '')}, ${e(kapan(o))}</small></span></button></li>`).join('')}</ul>` : '');
}
