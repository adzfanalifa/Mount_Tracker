// Info tampilan gunung untuk desain. Id gunung dari backend berupa angka ('1', '2', ...),
// jadi pencocokan memakai nama gunung, bukan id.

const BY_NAME = {
  rinjani: { park: 'TAMAN NASIONAL GUNUNG RINJANI', region: 'Lombok, Nusa Tenggara Barat', short: 'Lombok' },
  gede: { park: 'TAMAN NASIONAL GUNUNG GEDE PANGRANGO', region: 'Cianjur, Jawa Barat', short: 'Jawa Barat' },
  pangrango: { park: 'TAMAN NASIONAL GUNUNG GEDE PANGRANGO', region: 'Bogor, Jawa Barat', short: 'Jawa Barat' },
  carstensz: { park: 'TAMAN NASIONAL LORENTZ', region: 'Papua Tengah', short: 'Papua' },
};

const key = (m) => String((m && m.name) || '').trim().toLowerCase();
export const isRinjani = (m) => key(m) === 'rinjani';

export function mountainInfo(m) {
  const k = BY_NAME[key(m)] || {};
  return {
    park: k.park || `GUNUNG ${String((m && m.name) || '').toUpperCase()}`,
    region: (m && m.province) || k.region || 'Indonesia',
    short: (m && m.province) || k.short || 'Indonesia',
  };
}

const HERO = require('../../assets/design/hero-rinjani.jpg');
// Foto gunung dari backend (/images/...) jika ada; selain itu foto Rinjani dari desain.
export function heroSource(m) {
  if (m && m.imageUrl) return { source: { uri: m.imageUrl }, mirrored: false };
  return { source: HERO, mirrored: true };
}

export const via = (trail) => { const s = String(trail || ''); const i = s.indexOf('via '); return i >= 0 ? s.slice(i) : s; };