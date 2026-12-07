// Data perencanaan (porting dari desain Figma: expedition-data.ts)
export const gearItems = [
  { id: 'tent', name: 'Tenda kapasitas 3 orang', category: 'Bermalam', unit: 'buah', weight: 2.8, price: 60000, shared: true, essential: true, note: 'Flysheet dan pasak termasuk', quantity: (t) => (t.nights > 0 ? Math.ceil(t.people / 3) : 0) },
  { id: 'sleep', name: 'Sleeping bag', category: 'Bermalam', unit: 'buah', weight: 0.9, price: 25000, shared: false, essential: true, note: 'Sesuaikan rating suhu dengan prakiraan cuaca', quantity: (t) => (t.nights > 0 ? t.people : 0) },
  { id: 'mat', name: 'Matras isolasi', category: 'Bermalam', unit: 'buah', weight: 0.35, price: 10000, shared: false, essential: true, note: 'Isolasi dari permukaan tanah', quantity: (t) => (t.nights > 0 ? t.people : 0) },
  { id: 'tarp', name: 'Flysheet tambahan', category: 'Bermalam', unit: 'buah', weight: 0.6, price: 20000, shared: true, essential: false, note: 'Tambahan perlindungan area bersama', quantity: (t) => (t.rainy ? Math.ceil(t.people / 4) : 0) },
  { id: 'stove', name: 'Kompor portabel', category: 'Memasak', unit: 'set', weight: 0.4, price: 25000, shared: true, essential: true, note: 'Gunakan di area terbuka, bukan di dalam tenda', quantity: (t) => Math.ceil(t.people / 4) },
  { id: 'gas', name: 'Gas bahan bakar', category: 'Memasak', unit: 'tabung', weight: 0.23, price: 25000, shared: true, essential: true, note: 'Estimasi; sesuaikan dengan menu dan kompor', quantity: (t) => Math.ceil((t.people * t.days) / 8) },
  { id: 'cook', name: 'Nesting & alat masak', category: 'Memasak', unit: 'set', weight: 0.6, price: 20000, shared: true, essential: true, note: 'Satu set untuk maksimal 4 pendaki', quantity: (t) => Math.ceil(t.people / 4) },
  { id: 'lamp', name: 'Headlamp & baterai', category: 'Pribadi', unit: 'set', weight: 0.15, price: 15000, shared: false, essential: true, note: 'Periksa baterai sebelum summit attack', quantity: (t) => t.people },
  { id: 'jacket', name: 'Jaket insulasi', category: 'Pribadi', unit: 'buah', weight: 0.65, price: 35000, shared: false, essential: true, note: 'Lapisan hangat untuk malam dan puncak', quantity: (t) => t.people },
  { id: 'rain', name: 'Jas hujan', category: 'Pribadi', unit: 'buah', weight: 0.35, price: 30000, shared: false, essential: true, note: 'Tetap dibawa meskipun musim kering', quantity: (t) => t.people },
  { id: 'clothes', name: 'Pakaian cadangan', category: 'Pribadi', unit: 'set', weight: 0.35, price: 0, shared: false, essential: false, note: 'Simpan dalam kantong kedap air', quantity: (t) => t.people * Math.ceil(t.days / 2) },
  { id: 'aid', name: 'Kotak P3K kelompok', category: 'Keselamatan', unit: 'set', weight: 0.4, price: 50000, shared: true, essential: true, note: 'Obat pribadi dihitung terpisah', quantity: (t) => Math.ceil(t.people / 6) },
  { id: 'blanket', name: 'Emergency blanket', category: 'Keselamatan', unit: 'buah', weight: 0.06, price: 15000, shared: false, essential: true, note: 'Perlengkapan darurat setiap pendaki', quantity: (t) => t.people },
  { id: 'trash', name: 'Kantong sampah', category: 'Keselamatan', unit: 'buah', weight: 0.03, price: 3000, shared: true, essential: true, note: 'Bawa turun seluruh sampah', quantity: (t) => Math.ceil(t.people / 3) * t.days },
  { id: 'meal', name: 'Makanan utama', category: 'Logistik', unit: 'porsi', weight: 0.22, price: 20000, shared: false, essential: true, note: '3 porsi per orang per hari', quantity: (t) => t.people * t.days * 3 },
  { id: 'snack', name: 'Camilan energi', category: 'Logistik', unit: 'paket', weight: 0.08, price: 10000, shared: false, essential: false, note: '2 paket per orang per hari', quantity: (t) => t.people * t.days * 2 },
  { id: 'water', name: 'Air minum', category: 'Logistik', unit: 'liter', weight: 1, price: 7000, shared: false, essential: true, note: 'Estimasi dasar 3 L/orang/hari; bukan saran medis', quantity: (t) => t.people * t.days * 3 },
];

export function calculateGear(trip, overrides = {}) {
  return gearItems.map((item) => {
    const custom = overrides[item.id] || {};
    const quantity = custom.quantity ?? item.quantity(trip);
    const weight = custom.weight ?? item.weight;
    const price = custom.price ?? (item.category === 'Bermalam' || ['stove', 'cook', 'lamp', 'jacket'].includes(item.id)
      ? item.price * Math.max(1, trip.nights)
      : item.price);
    return { ...item, quantity, weight, price, totalWeight: quantity * weight, totalPrice: quantity * price };
  });
}

// Format angka gaya Indonesia tanpa bergantung pada Intl (aman di Hermes).
export function decimal(value, digits = 1) {
  const neg = value < 0;
  const f = Math.pow(10, digits);
  const r = Math.round(Math.abs(value) * f) / f;
  let [i, d] = String(r).split('.');
  i = i.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (neg ? '-' : '') + i + (d ? ',' + d : '');
}
export const rupiah = (value) => 'Rp ' + decimal(Math.round(value), 0);

export const routeStops = [
  { id: 'base', short: 'Basecamp', name: 'Sembalun', elevation: 1156, km: 0, duration: 0, x: 98, y: 350, terrain: 'Permukiman & jalur tanah', facilities: ['Registrasi', 'Toilet', 'Warung'], description: 'Titik awal ilustrasi jalur. Selesaikan registrasi dan pemeriksaan perlengkapan sebelum berangkat.', caution: 'Pastikan izin pendakian dan kondisi jalur kepada pengelola.' },
  { id: 'pos1', short: 'Pos 1', name: 'Pemantauan', elevation: 1300, km: 3.8, duration: 90, x: 223, y: 310, terrain: 'Padang savana terbuka', facilities: ['Area istirahat'], description: 'Jalur awal melintasi savana. Minim naungan; atur ritme dan lindungi diri dari paparan matahari.', caution: 'Cuaca panas dapat meningkatkan kebutuhan cairan.' },
  { id: 'pos2', short: 'Pos 2', name: 'Tengengean', elevation: 1500, km: 6.4, duration: 60, x: 326, y: 251, terrain: 'Savana & tanjakan ringan', facilities: ['Area istirahat'], description: 'Tempat mengevaluasi kondisi tim sebelum melanjutkan ke area dengan tanjakan lebih panjang.', caution: 'Jangan mengandalkan sumber air tanpa konfirmasi pengelola.' },
  { id: 'pos3', short: 'Pos 3', name: 'Pada Balong', elevation: 1800, km: 9.2, duration: 90, x: 442, y: 290, terrain: 'Bukit & tanjakan berulang', facilities: ['Area istirahat'], description: 'Bagian transisi menuju tanjakan yang lebih berat. Bagi beban dan jaga jarak aman antarpendaki.', caution: 'Medan dapat licin setelah hujan; perhatikan pijakan.' },
  { id: 'camp', short: 'Plawangan', name: 'Plawangan Sembalun', elevation: 2639, km: 16, duration: 240, x: 563, y: 177, terrain: 'Tanjakan curam & punggungan', facilities: ['Area kemah'], description: 'Area rencana bermalam dan persiapan summit attack. Pilih lokasi tenda sesuai arahan petugas.', caution: 'Angin kencang dan suhu rendah. Evaluasi cuaca sebelum summit.' },
  { id: 'summit', short: 'Puncak', name: 'Puncak Rinjani', elevation: 3726, km: 21.2, duration: 240, x: 685, y: 81, terrain: 'Pasir vulkanik & punggungan sempit', facilities: ['Tanpa fasilitas'], description: 'Segmen paling menantang pada ilustrasi ini. Pertimbangkan kondisi fisik, cuaca, dan waktu untuk kembali.', caution: 'Berbalik jika kondisi tidak aman; keputusan akhir mengikuti pemandu dan pengelola.' },
];