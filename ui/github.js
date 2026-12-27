// Versi GitHub Pages: menyambungkan perangkat pengelola ke repo supaya perubahannya bisa dilihat semua orang.
import { $, e, ik, K } from './dasar.js';
import { pasangKunci } from '../mesin/github.js';

export function bukaKunci(soal = '') {
  const R = K.web.github, izin = new URLSearchParams({ name: 'Jadwal SMANESA', description: 'Menyimpan jadwal dari halaman web', target_name: R.pemilik, expires_in: 366, contents: 'write' });
  $('#dlg').innerHTML = `<form method="dialog" id="f-github"><div class="pala dua"><h2 id="dlg-judul">Simpan ke GitHub</h2><button class="tutup" type="button" data-aksi="tutup-dlg" aria-label="Tutup">${ik('tutup')}</button></div>
  <div><p>Hanya untuk pengelola, yaitu pemilik akun GitHub <b>${e(R.pemilik)}</b>. Cukup sekali di perangkat ini.</p>${soal ? `<p class="soal buruk">${e(soal)}</p>` : ''}</div>
  <ol class="butir"><li><a href="https://github.com/settings/personal-access-tokens/new?${e(izin)}" target="_blank" rel="noopener">Buat kunci di GitHub</a>. Nama dan izinnya sudah terisi.</li><li>Di bagian Repository access, pilih “Only select repositories”, lalu pilih <b>${e(R.nama)}</b>.</li><li>Tekan Generate token, salin kuncinya, lalu tempel di sini.</li></ol>
  <label class="isian">Kunci GitHub<input id="gh-kunci" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…" required></label>
  <p class="redup">Kuncinya hanya disimpan di browser perangkat ini. Jangan dikirim ke siapa pun.</p>
  <div class="kaki"><button class="tb polos" type="button" data-aksi="tutup-dlg">Batal</button><button class="tb" type="submit">${K.kotor ? 'Sambungkan dan simpan' : 'Sambungkan'}</button></div></form>`;
  const D = $('#dlg'); if (!D.open) D.showModal(); D.scrollTop = 0;
}
/** Kunci dari lembar isian. Hasil: true kalau ada isinya. */
export function pasang() { const k = $('#gh-kunci').value.trim(); if (!k) return false; pasangKunci(k); $('#dlg').close(); return true; }
/** Kotak di menu Susun, di bawah Unduh Excel. */
export const kotakGithub = () => !K.web?.github ? '' : `<div class="gh"><h3>Simpan ke GitHub</h3><p>${K.kotor ? 'Ada perubahan yang belum dilihat orang lain.' : 'Yang dilihat orang lain sudah sama dengan yang di sini.'}</p>${K.kotor || K.web.boleh ? `<div class="deret">${K.kotor ? `<button class="tb" data-aksi="${K.web.boleh ? 'simpan-web' : 'kunci-github'}">Simpan ke GitHub</button>` : ''}${K.web.boleh ? '<button class="taut" data-aksi="lupa-github">Lupakan kunci GitHub di perangkat ini</button>' : ''}</div>` : ''}</div>`;
