// Tempat mengambil berkas pendamping. Versi satu file mengganti isi objek ini dengan data yang ditanam di dalamnya.
const alamat = f => new URL(f, document.baseURI).href;
const github = !!document.querySelector('meta[name="github"]');      // di GitHub Pages datanya bisa berganti kapan saja, jadi jangan memakai simpanan browser
const ambil = async (f, jenis, segar) => { const r = segar ? await fetch(`${alamat(f)}?t=${Date.now()}`, { cache: 'no-store' }) : await fetch(alamat(f)); if (!r.ok) throw new Error(`Berkas ${f} tidak bisa dimuat (${r.status})`); return r[jenis](); };
export const sumber = globalThis.SUMBER || {
  wasm: () => ambil('mesin/cpsat.wasm', 'arrayBuffer'),
  jadwal: () => ambil('data/jadwal.json', 'json', github),
  buku: async () => { const { isi } = await ambil('data/buku.json', 'json'); return Uint8Array.from(atob(isi), c => c.charCodeAt(0)); },
  pekerja: async () => new Worker(alamat('mesin/pekerja.js?v=f0e087b3'), { type: 'module' }),
};
