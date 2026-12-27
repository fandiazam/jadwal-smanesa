// Versi GitHub Pages: menyimpan perubahan supaya dilihat semua orang. Yang menyimpan cukup tahu kata sandinya; kata sandi itu dibuat pemilik repo.
import { $, e, ik, K, beri } from './dasar.js?v=f0e087b3';

const pala = judul => `<div class="pala dua"><h2 id="dlg-judul">${judul}</h2><button class="tutup" type="button" data-aksi="tutup-dlg" aria-label="Tutup">${ik('tutup')}</button></div>`, soal = s => `<p class="soal buruk" role="alert"${s ? '' : ' hidden'}>${e(s)}</p>`;
function lembar(id, isi) { $('#dlg').innerHTML = `<form method="dialog" id="${id}">${isi}</form>`; const D = $('#dlg'); if (!D.open) D.showModal(); D.scrollTop = 0; }
const kaki = (batal, jadi) => `<div class="kaki"><button class="tb polos" type="button" data-aksi="tutup-dlg">${batal}</button><button class="tb" type="submit">${jadi}</button></div>`;

/** Untuk yang mau menyimpan dari perangkat yang belum pernah memasukkan kata sandi. */
export function tanyaSandi(s = '') {
  lembar('f-sandi', `${pala('Simpan untuk semua')}<div><p>Masukkan kata sandi dari pengelola jadwal. Cukup sekali di perangkat ini, tidak perlu akun GitHub.</p>${soal(s)}</div>
  <label class="isian">Kata sandi<input id="gh-sandi" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" required></label>
  <button class="taut" type="button" data-aksi="atur-sandi" style="justify-self:start">Saya pengelolanya, buat kata sandi</button>${kaki('Batal', K.kotor ? 'Simpan' : 'Masuk')}`);
}
/** Untuk pemilik repo: membuat atau mengganti kata sandinya. */
export function aturSandi(s = '') {
  const R = K.web.github, izin = new URLSearchParams({ name: 'Jadwal SMANESA', description: 'Menyimpan jadwal dari halaman web', target_name: R.pemilik, expires_in: 366, contents: 'write' });
  lembar('f-kunci', `${pala('Buat kata sandi')}<div><p>Untuk pemilik akun GitHub <b>${e(R.pemilik)}</b>. Orang yang diberi kata sandinya bisa menyimpan jadwal tanpa akun GitHub.</p>${soal(s)}</div>
  <ol class="butir"><li><a href="https://github.com/settings/personal-access-tokens/new?${e(izin)}" target="_blank" rel="noopener">Buat kunci di GitHub</a>. Nama dan izinnya sudah terisi.</li><li>Di bagian Repository access, pilih “Only select repositories”, lalu pilih <b>${e(R.nama)}</b>.</li><li>Tekan Generate token, salin kuncinya, lalu tempel di sini.</li></ol>
  <label class="isian">Kunci GitHub<input id="gh-kunci" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…" required></label>
  <p class="redup">Mengganti kata sandi? Hapus juga kunci lamanya di <a href="https://github.com/settings/personal-access-tokens" target="_blank" rel="noopener">daftar kunci GitHub</a>, supaya kata sandi lama tidak berlaku lagi.</p>${kaki('Batal', 'Buat kata sandi')}`);
}
const pesan = sandi => `Jadwal pelajaran: ${location.origin}${location.pathname}\nSesudah mengubah jadwal, tekan "Simpan untuk semua", lalu masukkan kata sandi ini:\n${sandi}`;
let kini = '';
function tampilSandi(sandi) {
  kini = sandi; lembar('f-jadi', `${pala('Kata sandinya')}<p class="sandi">${e(sandi)}</p><div><p>Kirim ke orang yang boleh mengubah jadwal. Siapa pun yang tahu kata sandi ini bisa mengubah jadwal untuk semua orang.</p><p style="margin-top:10px"><b>Simpan sekarang.</b> Sesudah ditutup, kata sandinya tidak bisa dilihat lagi.</p></div>
  <button class="tb garis" type="button" data-aksi="salin-sandi">Salin pesan untuk dikirim</button>${K.kotor ? kaki('Tutup', 'Simpan jadwalnya') : '<div class="kaki"><button class="tb" type="submit">Selesai</button></div>'}`);
}
export async function salinSandi(b) { try { await navigator.clipboard.writeText(pesan(kini)); b.textContent = 'Pesan sudah disalin'; } catch { beri('Tidak bisa menyalin otomatis. Tekan lama kata sandinya untuk menyalin.'); } }

/** Mengirim lembar isian f. Hasil: true kalau perubahan sesudah ini langsung disimpan. */
export async function kirim(f) {
  const b = f.querySelector('[type=submit]'), s = f.querySelector('.soal'), semula = b.textContent; if (f.id === 'f-jadi') { $('#dlg').close(); return K.kotor; }
  const isi = f.querySelector('input').value.trim(); if (!isi) return false; b.disabled = true; b.textContent = 'Memeriksa…'; s.hidden = true;
  try { if (f.id === 'f-kunci') { const sandi = await K.web.buatSandi(isi); if (f.isConnected) tampilSandi(sandi); return false; } await K.web.masuk(isi); $('#dlg').close(); return true; }
  catch (g) { s.textContent = g.message; s.hidden = false; b.disabled = false; b.textContent = semula; return false; }
}
/** Kotak di menu Susun, di bawah Unduh Excel. */
export const kotakGithub = () => !K.web?.github ? '' : `<div class="gh"><h3>Simpan untuk semua</h3><p>${K.kotor ? 'Ada perubahan yang belum dilihat orang lain.' : 'Yang dilihat orang lain sudah sama dengan yang di sini.'}</p>${K.kotor ? `<div class="deret"><button class="tb" data-aksi="${K.web.boleh ? 'simpan-web' : 'tanya-sandi'}">Simpan untuk semua</button></div>` : ''}<div class="deret"><button class="taut" data-aksi="atur-sandi">Atur kata sandi</button>${K.web.boleh ? '<button class="taut" data-aksi="lupa-github">Lupakan kata sandi di perangkat ini</button>' : ''}</div></div>`;
