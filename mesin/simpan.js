// Penyimpanan: di perangkat ini (localStorage), di web (db milik halaman), dan sebagai file unduhan.
import { naikkan } from './inti.js?v=37b2fbbf';
const KUNCI = 'jadwal-smanesa-1', DOK = 'jadwal/aktif', POTONG = 180000;

const b64 = b => { let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
const dariB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const alirkan = async (b, T) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new T('deflate-raw'))).arrayBuffer());
export async function mampat(b) { try { return { z: 1, isi: b64(await alirkan(b, CompressionStream)) }; } catch { return { z: 0, isi: b64(b) }; } }
export const kembang = async ({ z, isi }) => z ? alirkan(dariB64(isi), DecompressionStream) : dariB64(isi);

/** Data jadwal <-> teks. Grid ditulis ringkas: satu baris teks per jam. */
export const kemas = d => JSON.stringify({ v: 1, nama: d.nama, waktu: d.waktu, p: { ...d.p, grid: d.p.grid.map(h => h.map(j => j.join(','))) } });
function sah({ p }) {                                      // data dari luar diperiksa dulu sebelum ditampilkan
  const angka = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  return p.kelas.every(k => /^(X|XI|XII)-[A-Z0-9]{1,3}$/.test(k)) && p.hari.length === 5 && p.hari.every(h => angka(h.jam, 1, 12)) && Object.keys(p.guru).every(t => /^\d{1,3}$/.test(t))
    && p.beban.every(([t, k, h]) => p.guru[t] && angka(k, 0, p.kelas.length - 1) && angka(h, 1, 20)) && p.piket.length === 5 && p.piket.every(q => [q.guru, q.wk].every(L => Array.isArray(L) && L.every(t => /^\d{1,3}$/.test(t)))) && sahAturan(p.aturan, angka);
}
function sahAturan(a, angka) {
  const jam = v => v == null || angka(v, 1, 12), tiga = v => v == null || [0, 3, 5].includes(v), utuh = v => v == null || v === 0 || v === 1, guru = Object.values(a.guru);
  if (a.v !== 2) return guru.every(q => /^[ycst]{5}$/.test(q.hari) && angka(q.dari, 1, 12) && angka(q.sampai, 1, 12) && [0, 3, 5].includes(q.tiga));
  const perHari = o => o == null || Object.entries(o).every(([d, L]) => /^[0-4]$/.test(d) && Array.isArray(L) && L.length === 2 && angka(L[0], 1, 12) && angka(L[1], L[0], 12));
  return guru.every(q => /^[.yct]{5}$/.test(q.hari) && jam(q.dari) && jam(q.sampai) && tiga(q.tiga) && utuh(q.utuh) && jam(q.maks) && perHari(q.jam)) && Object.values(a.mapel).every(q => jam(q.dari) && jam(q.sampai) && tiga(q.tiga)) && a.mgmp.length === 5 && a.mgmp.every(L => L.every(m => typeof m === 'string' && m.length < 60)) && ['maks', 'min', 'minTiga'].every(f => angka(a[f], 1, 12)) && utuh(a.utuh);
}
export function buka(s) { const o = typeof s === 'string' ? JSON.parse(s) : s; if (o.v !== 1 || !sah(o)) throw new Error('Isi data jadwal tidak dikenali.'); return { ...o, p: naikkan({ ...o.p, grid: o.p.grid.map(h => h.map(j => j.split(','))) }) }; }

// ---- perangkat ini ----
let bukuTersimpan = null;
export async function simpanLokal(d, versiWeb, kotor = true) {
  try {
    if (d.buku && d.buku !== bukuTersimpan) { localStorage.setItem(KUNCI + '-buku', JSON.stringify(await mampat(d.buku))); bukuTersimpan = d.buku; }
    localStorage.setItem(KUNCI, JSON.stringify({ d: kemas(d), versiWeb, kotor, buku: !!d.buku }));
  } catch { /* penyimpanan penuh atau dimatikan: jadwal tetap ada selama halaman terbuka */ }
}
export async function muatLokal() {
  try { const o = JSON.parse(localStorage.getItem(KUNCI)); if (!o) return null; const d = buka(o.d); d.buku = null; if (o.buku) { d.buku = await kembang(JSON.parse(localStorage.getItem(KUNCI + '-buku'))); bukuTersimpan = d.buku; } return { d, versiWeb: o.versiWeb, kotor: o.kotor }; } catch { return null; }
}
export function hapusLokal() { try { localStorage.removeItem(KUNCI); localStorage.removeItem(KUNCI + '-buku'); } catch { /* abaikan */ } bukuTersimpan = null; }

// ---- web: satu dokumen jadwal, ditambah potongan buku kerja kalau file Excel-nya diganti ----
export async function sambungWeb(saatAda, saatPutus) {
  const [db, user] = await Promise.all(['db', 'user'].map(n => window.claude.use(n).catch(() => null))); if (!db) return null;
  let boleh = false; try { boleh = !!(await user?.canEdit()); } catch { /* anggap hanya melihat */ }
  const web = {
    boleh, isi: null, milikku: null,
    async simpan(d) {
      const waktu = new Date().toISOString(), lama = web.isi?.buku; let buku = null; web.milikku = waktu;
      if (d.buku) {
        const { z, isi } = await mampat(d.buku), id = Date.now().toString(36), n = Math.ceil(isi.length / POTONG);
        for (let i = 0; i < n; i++) await db.doc(`buku/${id}-${i}`).set({ isi: isi.slice(i * POTONG, (i + 1) * POTONG) });
        buku = { id, n, z };
      }
      await db.doc(DOK).set({ waktu, isi: kemas(d), buku });
      if (lama) for (let i = 0; i < lama.n; i++) db.doc(`buku/${lama.id}-${i}`).delete().catch(() => { });
      return waktu;
    },
    async ambilBuku({ id, n, z }) { const s = await Promise.all(Array.from({ length: n }, (_, i) => db.doc(`buku/${id}-${i}`).get())); if (s.some(x => !x.exists)) throw new Error('File Excel di web tidak lengkap.'); return kembang({ z, isi: s.map(x => x.data().isi).join('') }); },
  };
  db.doc(DOK).onSnapshot(s => { if (s.exists && !s.metadata.hasPendingWrites) { web.isi = s.data(); if (web.isi.waktu !== web.milikku) saatAda(web.isi); } }, saatPutus);
  return web;
}

/** Isi file Excel yang dipilih, setelah dipastikan jenisnya .xls. */
export async function byteXls(f) {
  if (f.size > 20e6) throw new Error('Ukurannya terlalu besar.'); const b = new Uint8Array(await f.arrayBuffer());
  if (b[0] === 0x50 && b[1] === 0x4B) throw new Error('Ini file .xlsx atau ZIP. Simpan dulu dari Excel sebagai “Excel 97-2003 Workbook (.xls)”, lalu buka lagi.'); return b;
}

// ---- unduhan ----
export function unduhLangsung(nama, byte) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([byte], { type: 'application/vnd.ms-excel' })); a.download = nama; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
const TABEL = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
const crc = b => { let c = 0xFFFFFFFF; for (const x of b) c = TABEL[(c ^ x) & 255] ^ c >>> 8; return (c ^ 0xFFFFFFFF) >>> 0; };
/** ZIP berisi satu file. */
export async function zip(nama, byte) {
  let isi = byte, cara = 0; try { const k = await alirkan(byte, CompressionStream); if (k.length < byte.length) { isi = k; cara = 8; } } catch { /* simpan tanpa mampat */ }
  const n = new TextEncoder().encode(nama), t = new Date(), jam = t.getHours() << 11 | t.getMinutes() << 5 | t.getSeconds() >> 1, tgl = t.getFullYear() - 1980 << 9 | t.getMonth() + 1 << 5 | t.getDate(), c = crc(byte);
  const h = new Uint8Array(30 + n.length), p = new Uint8Array(46 + n.length), a = new Uint8Array(22), H = new DataView(h.buffer), P = new DataView(p.buffer), A = new DataView(a.buffer);
  const isian = (V, o) => { V.setUint16(o, 20, true); V.setUint16(o + 2, 0x800, true); V.setUint16(o + 4, cara, true); V.setUint16(o + 6, jam, true); V.setUint16(o + 8, tgl, true); V.setUint32(o + 10, c, true); V.setUint32(o + 14, isi.length, true); V.setUint32(o + 18, byte.length, true); V.setUint16(o + 22, n.length, true); };
  H.setUint32(0, 0x04034b50, true); isian(H, 4); h.set(n, 30);
  P.setUint32(0, 0x02014b50, true); P.setUint16(4, 20, true); isian(P, 6); p.set(n, 46);
  A.setUint32(0, 0x06054b50, true); A.setUint16(8, 1, true); A.setUint16(10, 1, true); A.setUint32(12, p.length, true); A.setUint32(16, h.length + isi.length, true);
  const o = new Uint8Array(h.length + isi.length + p.length + 22); o.set(h); o.set(isi, h.length); o.set(p, h.length + isi.length); o.set(a, h.length + isi.length + p.length); return o;
}
