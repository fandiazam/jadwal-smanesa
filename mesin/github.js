// Versi GitHub Pages. Jadwal yang dilihat semua orang adalah berkas data/jadwal.json di repo; halaman ini mengubahnya lewat GitHub API.
// Yang boleh menulis hanya pemegang kunci (token) GitHub pemilik repo. Supaya orang lain tidak perlu akun GitHub, kunci itu disimpan
// di data/kunci.json dalam keadaan tersandi (AES-GCM, PBKDF2) dan hanya terbuka dengan kata sandi dari pemiliknya.
// File Excel-nya tidak pernah diunggah, karena repo ini bisa dibuka siapa saja sedangkan isinya memuat NIP dan sheet lain.
import { kemas } from './simpan.js?v=37b2fbbf';
const KUNCI = 'jadwal-smanesa-github', JEDA = 180000, TAYANG = 15 * 60000, PUTARAN = 1000000;

const b64 = b => { let t = ''; for (let i = 0; i < b.length; i += 32768) t += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(t); }, dari64 = s => Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0));
const byte = s => new TextEncoder().encode(s), teks = b => new TextDecoder().decode(b), bungkus = isi => ({ waktu: JSON.parse(isi).waktu || '', isi, buku: null });

/** Repo tempat halaman ini tayang, dari <meta name="github" content="pemilik/repo@cabang">; null kalau bukan versi GitHub. */
export const repo = () => { const m = /^([\w.-]+)\/([\w.-]+)@([\w./-]+)$/.exec(document.querySelector('meta[name="github"]')?.content || ''); return m && { pemilik: m[1], nama: m[2], cabang: m[3] }; };

let ingat = ''; const kunci = () => { try { return localStorage.getItem(KUNCI) || ingat; } catch { return ingat; } };
function pasangKunci(k) { ingat = k; try { localStorage.setItem(KUNCI, k); } catch { /* berlaku selama halaman terbuka */ } }
export function lupakanKunci() { ingat = ''; try { localStorage.removeItem(KUNCI); } catch { /* abaikan */ } }

// ---- kata sandi ----
// Dibuatkan, tidak dipilih sendiri: berkas tersandinya bisa diunduh siapa saja, jadi kata sandinya harus sulit ditebak. Empat kata dari 256 dan empat angka.
const KATA = `
anggur angin angsa apel arang arus asam atap awan ayam ayunan badai bakso balon bambu bangku bantal batik batu bawang bayam bebek beras besi bintang biola biru botol buah buku bulan bumi
bunga burung cabai cahaya cangkir capung cemara cengkeh ceri cermin cincin cokelat dahan danau dapur daun delima dermaga desa domba duku durian ekor elang emas embun empang ember engsel enau fajar gading
gajah galah garam garpu gelas gelang gembok gendang gerbang gerobak gitar gong gula gunting gunung guntur halaman harum hijau hujan hutan ikan intan itik jagung jahe jala jambu janur jarum jati jembatan
jendela jeruk jingga kabut kaca kacang kain kaktus kamera kamus kancil kapal kapas karang kartu kasur kawat kebun kecap kelapa kelinci kemiri kenanga kentang kerang kereta kertas kolam komet kompas kopi kota
kuda kunci kuning kunyit kurma kursi labu ladang lampu langit lapis laut layang lebah lemari lengkuas lereng lidi lilin limau logam lonceng lontar lumbung madu mangga mawar meja melati melon merah merak
merpati minyak mobil muara murai musik nanas nangka nasi nelayan nila obor oncom ombak padi pagar pagi palem panah pandan pantai papan pasar pasir payung pelangi pelita pena perahu perak pepaya pesawat
petai petani pinang pinus piring pisang pohon pulau rambutan ranting roda rotan roti rumah rumput rusa sagu salak sapi sarung sawah sawi sayur selada selasih semut sendok senja sepatu sepeda serai singkong
siput sirsak sisir songket suling sungai surya tahu tali taman tambak tangga tebu telaga telur tempe tenda terong teratai terompet tikar tomat topi tugu tulip tupai udang ungu wajan wayang wortel zaitun`.trim().split(/\s+/);
const buatSandi = () => { const [a, b, c, d, x, y, z] = crypto.getRandomValues(new Uint8Array(7)); return [a, b, c, d].map(i => KATA[i]).join('-') + '-' + String((x << 16 | y << 8 | z) % 10000).padStart(4, '0'); };
const rapikan = s => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');      // spasi, tanda hubung, dan huruf besar tidak berpengaruh
const gembok = async (sandi, garam, putaran) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: garam, iterations: putaran }, await crypto.subtle.importKey('raw', byte(rapikan(sandi)), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
async function sandikan(isi, sandi) { const garam = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)); return { v: 1, putaran: PUTARAN, garam: b64(garam), iv: b64(iv), isi: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await gembok(sandi, garam, PUTARAN), byte(isi)))) }; }
const bukaSandi = async (q, sandi) => teks(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: dari64(q.iv) }, await gembok(sandi, dari64(q.garam), q.putaran), dari64(q.isi)));

/** Sambungan ke repo, bentuknya sama dengan sambungWeb. saatAda(w) dipanggil tiap ada jadwal di web; versi: jadwal web yang terakhir dipakai perangkat ini. */
export function sambungGithub(saatAda, versi = '') {
  const R = repo(), salah = (teks, perluSandi) => Object.assign(new Error(teks), { sandi: !!perluSandi }), cabang = `ref=${encodeURIComponent(R.cabang)}`;
  const panggil = async (jalur, op) => { try { return await fetch(`https://api.github.com/repos/${R.pemilik}/${R.nama}/contents/data/${jalur}`, { cache: 'no-store', ...op, headers: { Accept: 'application/vnd.github+json', ...op?.headers } }); } catch { throw salah('GitHub tidak bisa dihubungi. Periksa internetnya, lalu coba lagi.'); } };
  /** Baca (tanpa isi) atau tulis berkas dengan kunci k. Berkas yang belum ada: null. */
  const minta = async (jalur, isi, k = kunci()) => {
    const r = await panggil(isi ? jalur : `${jalur}?${cabang}`, { method: isi ? 'PUT' : 'GET', headers: { Authorization: `Bearer ${k}` }, ...(isi && { body: JSON.stringify({ ...isi, branch: R.cabang }) }) });
    if (r.ok) return r.json(); if (r.status === 404 && !isi) return null; if (r.status === 401 && k === kunci()) lupakanKunci();
    throw r.status === 401 ? salah('Kata sandinya sudah tidak berlaku. Minta yang baru ke pengelola.', true) : r.status === 403 || r.status === 404 ? salah(`Kunci GitHub-nya belum boleh menulis ke repo ${R.nama}. Buat kunci lagi, lalu pilih repo itu.`, true) : r.status === 409 || r.status === 422 ? salah('Jadwal di web baru saja berubah. Coba simpan lagi.') : salah(`GitHub menolak (${r.status}). Coba lagi nanti.`);
  };
  const web = {
    github: R, get boleh() { return !!kunci(); }, isi: null, milikku: versi,
    async simpan(d, dari) {
      const lama = await minta('jadwal.json'), w = bungkus(teks(dari64(lama.content)));
      if (dari && w.waktu > dari) { saatAda(w); throw salah('Ada jadwal yang lebih baru di web. Pilih dulu mana yang dipakai.'); }
      const waktu = new Date().toISOString(), isi = kemas({ ...d, waktu });
      await minta('jadwal.json', { message: `Jadwal diperbarui dari web, ${waktu.slice(0, 16).replace('T', ' ')} UTC`, sha: lama.sha, content: b64(byte(isi)) });
      web.isi = { waktu, isi, buku: null }; return web.milikku = waktu;
    },
    /** Untuk siapa saja: kata sandi dari pengelola membuka kunci, lalu kuncinya diingat di perangkat ini. */
    async masuk(sandi) {
      let r = await panggil(`kunci.json?${cabang}`), q = r.ok ? JSON.parse(teks(dari64((await r.json()).content))) : null;
      if (!q && r.status !== 404) { r = await fetch(new URL(`data/kunci.json?t=${Date.now()}`, document.baseURI), { cache: 'no-store' }).catch(() => null); q = r?.ok ? await r.json() : null; }      // batas permintaan GitHub habis: pakai yang tayang
      if (!q) throw salah('Kata sandinya belum dibuat oleh pengelola.');
      let k; try { k = await bukaSandi(q, sandi); } catch { throw salah('Kata sandinya salah. Periksa lagi hurufnya.'); } pasangKunci(k);
    },
    /** Untuk pemilik repo: kunci GitHub disimpan tersandi di repo. Hasil: kata sandinya. */
    async buatSandi(k) {
      let ada; try { ada = await minta('kunci.json', null, k); } catch (g) { throw g.sandi ? salah('Kuncinya salah atau sudah kedaluwarsa. Buat kunci baru.') : g; }
      const sandi = buatSandi(); await minta('kunci.json', { message: 'Kata sandi untuk menyimpan diperbarui', ...(ada && { sha: ada.sha }), content: b64(byte(JSON.stringify(await sandikan(k, sandi)) + '\n')) }, k); pasangKunci(k); return sandi;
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
