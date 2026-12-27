// Versi GitHub Pages. Jadwal yang dilihat semua orang adalah berkas data/jadwal.json di repo.
// Pengelola menyimpannya lewat GitHub API dengan kunci (token) miliknya sendiri, yang hanya ada di browser perangkat itu.
// File Excel-nya tidak pernah diunggah, karena repo ini bisa dibuka siapa saja sedangkan isinya memuat NIP dan sheet lain.
import { kemas } from './simpan.js';
const KUNCI = 'jadwal-smanesa-github', JEDA = 180000, TAYANG = 15 * 60000;

const teks64 = s => { const b = new TextEncoder().encode(s); let t = ''; for (let i = 0; i < b.length; i += 32768) t += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(t); };
const dari64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));
const bungkus = isi => ({ waktu: JSON.parse(isi).waktu || '', isi, buku: null });

/** Repo tempat halaman ini tayang, dari <meta name="github" content="pemilik/repo@cabang">; null kalau bukan versi GitHub. */
export const repo = () => { const m = /^([\w.-]+)\/([\w.-]+)@([\w./-]+)$/.exec(document.querySelector('meta[name="github"]')?.content || ''); return m && { pemilik: m[1], nama: m[2], cabang: m[3] }; };

let ingat = ''; const kunci = () => { try { return localStorage.getItem(KUNCI) || ingat; } catch { return ingat; } };
export function pasangKunci(k) { ingat = k; try { localStorage.setItem(KUNCI, k); } catch { /* berlaku selama halaman terbuka */ } }
export function lupakanKunci() { ingat = ''; try { localStorage.removeItem(KUNCI); } catch { /* abaikan */ } }

/** Sambungan ke repo, bentuknya sama dengan sambungWeb. saatAda(w) dipanggil tiap ada jadwal di web; versi: jadwal web yang terakhir dipakai perangkat ini. */
export function sambungGithub(saatAda, versi = '') {
  const R = repo(), salah = (teks, perluKunci) => Object.assign(new Error(teks), { kunci: !!perluKunci });
  const minta = async (jalur, isi) => {
    let r; try { r = await fetch(`https://api.github.com/repos/${R.pemilik}/${R.nama}/${jalur}`, { method: isi ? 'PUT' : 'GET', cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${kunci()}`, 'X-GitHub-Api-Version': '2022-11-28' }, ...(isi && { body: JSON.stringify(isi) }) }); }
    catch { throw salah('GitHub tidak bisa dihubungi. Periksa internetnya, lalu coba lagi.'); }
    if (r.ok) return r.json(); if (r.status === 401) lupakanKunci();
    throw r.status === 401 ? salah('Kuncinya salah atau sudah kedaluwarsa. Buat kunci baru.', true) : r.status === 403 || r.status === 404 ? salah(`Kuncinya belum boleh menulis ke repo ${R.nama}. Buat kunci baru, lalu pilih repo itu.`, true) : r.status === 409 || r.status === 422 ? salah('Isi repo baru saja berubah. Coba simpan lagi.') : salah(`GitHub menolak (${r.status}). Coba lagi nanti.`);
  };
  const web = {
    github: R, get boleh() { return !!kunci(); }, isi: null, milikku: versi,
    async simpan(d, dari) {
      const lama = await minta(`contents/data/jadwal.json?ref=${encodeURIComponent(R.cabang)}`), w = bungkus(dari64(lama.content));
      if (dari && w.waktu > dari) { saatAda(w); throw salah('Ada jadwal yang lebih baru di web. Pilih dulu mana yang dipakai.'); }
      const waktu = new Date().toISOString(), isi = kemas({ ...d, waktu });
      await minta('contents/data/jadwal.json', { message: `Jadwal diperbarui dari web, ${waktu.slice(0, 16).replace('T', ' ')} UTC`, branch: R.cabang, sha: lama.sha, content: teks64(isi) });
      web.isi = { waktu, isi, buku: null }; return web.milikku = waktu;
    },
  };
  const lihat = async () => {
    try {
      const r = await fetch(new URL(`data/jadwal.json?t=${Date.now()}`, document.baseURI), { cache: 'no-store' }); if (!r.ok) return; const w = bungkus(await r.text());
      if (w.waktu < web.milikku && Date.now() - Date.parse(web.milikku) < TAYANG) return;      // yang baru disimpan dari sini belum tayang
      saatAda(w);
    } catch { /* sedang tidak ada internet: dicoba lagi nanti */ }
  };
  let tadi = 0; const cek = () => { if (document.visibilityState === 'visible' && Date.now() - tadi > 30000) { tadi = Date.now(); lihat(); } };
  document.addEventListener('visibilitychange', cek); setInterval(cek, JEDA); cek(); return web;
}
