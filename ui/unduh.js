// Unduhan Excel: tulis data ke buku kerja, baca ulang untuk memastikan isinya sama, lalu simpan.
import * as I from '../mesin/inti.js?v=f0e087b3';
import * as B from '../mesin/buku.js?v=f0e087b3';
import { Xls } from '../mesin/xls.js?v=f0e087b3';
import { sumber } from '../mesin/sumber.js?v=f0e087b3';
import { zip, unduhLangsung, byteXls, simpanLokal } from '../mesin/simpan.js?v=f0e087b3';
import { $, K, P, beri } from './dasar.js?v=f0e087b3';

export const namaFile = p => ['JADWAL_SEM', p.semester.toUpperCase(), (p.tahun.match(/\d{4}/g) || []).map(x => x.slice(2)).join('-'), 'jadual'].filter(Boolean).join('_') + '.xls';
const urut = L => L.map(b => b.join('|')).sort().join();

const urutPiket = p => p.piket.map(q => [q.guru, q.wk].map(L => [...L].sort().join('+')).join('/')).join();

export async function buatExcel() {
  const p = P(), x = new Xls(K.D.buku || await sumber.buku()); B.tulisBuku(x, p); const byte = x.simpan(), q = B.bacaBuku(new Xls(byte));
  if (I.beda(p, p.grid, q.grid).length || urut(p.beban) !== urut(q.beban) || Object.keys(p.guru).some(t => p.guru[t].nama !== q.guru[t]?.nama)) throw new Error('Isi file hasil tidak sama dengan data di layar.');
  return { byte, piket: urutPiket(p) === urutPiket(q) };      // piket: tabel petugas piket di file ini memuat semua petugasnya
}
/** Versi GitHub: file Excel-nya tidak ikut di web, jadi dipilih sekali di perangkat ini. */
export const perluBuku = () => !!K.web?.github && !K.D.buku;
/** File Excel yang dipilih hanya dipakai sebagai wadah; jadwal yang sedang dibuka tidak berubah. */
export async function pakaiBuku(f) {
  const lama = K.D.buku;
  try { K.D.buku = await byteXls(f); const { byte } = await buatExcel(), nama = namaFile(P()); simpanLokal(K.D, K.versiWeb, K.kotor); unduhLangsung(nama, byte); beri(`${nama} sedang diunduh. File ${f.name} diingat di perangkat ini untuk unduhan berikutnya.`, 9000); }
  catch (g) { K.D.buku = lama; beri(`${f.name} tidak bisa dipakai. ${g.message}`, 10000); }
}
export async function unduh(tombol) {
  if (perluBuku()) { $('#file-buku').click(); return; }
  const T = tombol.querySelector('span'), semula = T.textContent; tombol.disabled = true; T.textContent = 'Menyiapkan…';
  try {
    if (K.claude && !K.unduhan) beri(K.unduhan === null ? 'Pengunjung dari luar tidak bisa mengunduh.' : 'Unduhan belum siap. Coba lagi beberapa detik.');
    else {
      const { byte, piket } = await buatExcel(), nama = namaFile(P());
      if (!K.claude) { unduhLangsung(nama, byte); beri(`${nama} sedang diunduh.`); }
      else { await K.unduhan.save({ filename: nama.replace(/\.xls$/, '.zip'), data: new Blob([await zip(nama, byte)]) }); beri(`Tersimpan sebagai ZIP. Buka ZIP-nya untuk mengambil ${nama}.`, 9000); }
      if (!piket) beri('Petugas piketnya tidak semua muat di tabel piket file ini, jadi periksa lagi di Excel.', 12000);
    }
  } catch (g) { beri(g?.code === 'declined' ? 'Unduhan dibatalkan.' : g?.code === 'host_unavailable' ? 'Aplikasi ini belum bisa menyimpan file. Buka halaman ini di browser HP atau laptop, lalu unduh dari sana.' : `Unduhan gagal. ${g?.message || g?.code || g}`, 10000); }
  tombol.disabled = false; T.textContent = semula;
}
