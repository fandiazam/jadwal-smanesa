# Jadwal Pelajaran SMAN 1 Trenggalek

Halamannya: https://fandiazam.github.io/jadwal-smanesa/

Siapa saja bisa mencari jadwal guru dan kelas di halaman itu. Pengelola bisa menyusun ulang jadwalnya, mengganti guru, piket, dan aturan, lalu menyimpannya untuk semua orang.

## Mengubah jadwal

1. Buka halamannya, lalu ubah jadwalnya. Sebelum disimpan, perubahan hanya ada di perangkat itu.
2. Tekan **Simpan ke GitHub**. Yang pertama kali akan diminta kunci GitHub; langkahnya tertulis di sana.
3. Tunggu 1–2 menit. Yang membuka halaman ini akan melihat jadwal yang baru.

Setiap penyimpanan tercatat di riwayat [`data/jadwal.json`](../../commits/gh-pages/data/jadwal.json), jadi jadwal lama masih bisa dilihat.

## Isi repo

| Berkas | Isinya |
| --- | --- |
| `index.html`, `app.js`, `gaya.css`, `ui/` | halaman dan tampilannya |
| `mesin/` | aturan, penyusun jadwal otomatis, dan pembaca file Excel |
| `data/jadwal.json` | jadwal, piket, guru, dan aturannya |

File Excel jadwalnya tidak disimpan di sini. Saat mengunduh Excel, pengelola memilih file itu dari perangkatnya sendiri.

Lisensi huruf dan pustaka yang dipakai ada di `LISENSI.txt`.

© 2026 Developer: Fandi Azam Wiranata (SMANESA'18) | fandi.z.w@gmail.com
