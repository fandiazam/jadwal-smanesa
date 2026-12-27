// Pita tenun: jadwal seminggu digambar seperti kain. Satu baris = satu kelas, satu helai = satu pelajaran.
import { HARI, hariIni } from './dasar.js?v=f0e087b3';

const catat = new WeakMap(), kotak = (c, ...a) => c.roundRect ? c.roundRect(...a) : c.rect(...a.slice(0, 4));

/** nyala(t, d, j, k): benar untuk helai yang ditonjolkan. label: nama hari di bawah. */
export function pita(cv, p, grid, { nyala = null, label = true } = {}) {
  if (!cv) return; const g = () => gambar(cv, p, grid, nyala, label); catat.set(cv, g); g(); awasi.observe(cv);
}
const awasi = new ResizeObserver(L => { for (const x of L) catat.get(x.target)?.(); });
const ulang = () => { for (const cv of document.querySelectorAll('canvas')) catat.get(cv)?.(); };
document.fonts?.ready.then(ulang); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', ulang); new MutationObserver(ulang).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

function gambar(cv, p, grid, nyala, label) {
  const W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(3, devicePixelRatio || 1); if (!W || !H) return;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const c = cv.getContext('2d'), gaya = getComputedStyle(cv), warna = v => gaya.getPropertyValue(v).trim(), HELAI = { X: warna('--h-x').split(','), XI: warna('--h-xi').split(','), XII: warna('--h-xii').split(',') }, hampa = warna('--garis'), aksen = warna('--aksen');
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
  const n = p.kelas.length, kolom = p.hari.reduce((s, h) => s + h.jam, 0), jedaHari = Math.max(8, W * 0.02), sela = 1, bawah = label ? 27 : 0, antar = Math.max(3, H * 0.022);
  const L = (W - jedaHari * (p.hari.length - 1)) / kolom, tinggi = (H - bawah - antar * 2) / n, isi = Math.max(1.2, tinggi - Math.max(0.8, tinggi * 0.18)), r = Math.min(isi / 2, 1.5), kini = hariIni();
  let x = 0;
  p.hari.forEach((h, d) => {
    const awal = x; let y = 0;
    p.kelas.forEach((nama, k) => {
      const tk = nama.split('-')[0]; if (k && p.kelas[k - 1].split('-')[0] !== tk) y += antar;
      for (let j = 0; j < h.jam;) {
        const t = grid[d][j][k]; let b = j; while (t && b + 1 < h.jam && grid[d][b + 1][k] === t) b++;
        const on = t && nyala?.(t, d, j + 1, k), H4 = HELAI[tk] || HELAI.X; c.globalAlpha = nyala && !on ? 0.38 : 1; c.fillStyle = !t ? hampa : on ? aksen : H4[(+t * 7 + 3) % 4];
        c.beginPath(); kotak(c, x + j * L, y, (b - j + 1) * L - sela, isi, r); c.fill(); j = b + 1;
      }
      y += tinggi;
    });
    c.globalAlpha = 1;
    if (label) { const s = W > 560 ? HARI[d] : HARI[d].slice(0, 3); c.font = `${d === kini ? 600 : 400} 14px Figtree,system-ui,sans-serif`; c.textBaseline = 'alphabetic'; c.fillStyle = d === kini ? aksen : warna('--redup'); c.fillText(s, awal, H - 5); }
    x += h.jam * L + jedaHari;
  });
}
