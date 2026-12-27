# Jadwal Pelajaran SMAN 1 Trenggalek

Halamannya: https://fandiazam.github.io/jadwal-smanesa/

Siapa saja bisa mencari jadwal guru dan kelas di halaman itu. Pengelola bisa menyusun ulang jadwalnya, mengganti guru, piket, dan aturan, lalu menyimpannya untuk semua orang.

## Mengubah jadwal

1. Buka halamannya, lalu ubah jadwalnya. Sebelum disimpan, perubahan hanya ada di perangkat itu.
2. Tekan **Simpan untuk semua**, lalu masukkan kata sandi dari pengelola. Cukup sekali di tiap perangkat, dan tidak perlu akun GitHub.
3. Tunggu 1–2 menit. Yang membuka halaman ini akan melihat jadwal yang baru.

Setiap penyimpanan tercatat di riwayat [`data/jadwal.json`](../../commits/gh-pages/data/jadwal.json), jadi jadwal lama masih bisa dilihat.

## Kata sandi

Pengelola membuat atau menggantinya di menu **Susun**, bagian **Simpan untuk semua**. Yang tersimpan di `data/kunci.json` adalah kunci GitHub dalam keadaan tersandi, dan hanya terbuka dengan kata sandi itu. Untuk mencabut akses, hapus kuncinya di pengaturan GitHub, lalu buat kata sandi baru.

## Isi repo

| Berkas | Isinya |
| --- | --- |
| `index.html`, `app.js`, `gaya.css`, `ui/` | halaman dan tampilannya |
| `mesin/` | aturan, penyusun jadwal otomatis, dan pembaca file Excel |
| `data/jadwal.json` | jadwal, piket, guru, dan aturannya |
| `data/kunci.json` | kunci penyimpan yang tersandi, dibuat dari halamannya |

File Excel jadwalnya tidak disimpan di sini. Saat mengunduh Excel, pengelola memilih file itu dari perangkatnya sendiri.

Lisensi huruf dan pustaka yang dipakai ada di `LISENSI.txt`.

© 2026 Developer: Fandi Azam Wiranata (SMANESA'18) | fandi.z.w@gmail.com
