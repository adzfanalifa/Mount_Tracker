import { routeStops, decimal } from './expedition';
import { isRinjani, via } from './mountainInfo';

const pad = (n) => String(n).padStart(2, '0');
const hhmm = (d) => `${pad(d.getHours())}.${pad(d.getMinutes())}`;

// Titik-titik di kartu "Menuju puncak".
// dots: [{ label, state: 'done' | 'current' | 'next' }]
export function progressOf(trip) {
  const five = ['Pos 1', 'Pos 2', 'Pos 3', 'Pos 4', 'Puncak'];
  const fromCount = (n) => five.map((label, i) => ({ label, state: i < n - 1 ? 'done' : i === n - 1 ? 'current' : 'next' }));

  // 1) Pendakian aktif dengan data pos dari backend (check-in).
  const prog = trip && trip.status === 'active' && trip.progress;
  const cps = prog && Array.isArray(prog.checkpoints) ? prog.checkpoints : [];
  if (cps.length) {
    const lastDone = cps.reduce((a, c, i) => (c.status === 'done' || c.status === 'current' ? i : a), -1);
    const total = cps[cps.length - 1].distanceKm;
    const doneKm = lastDone >= 0 ? cps[lastDone].distanceKm || 0 : 0;
    const km = Math.max(doneKm, trip.distanceKm());
    const pct = lastDone === cps.length - 1 ? 100
      : total ? Math.round(Math.min(0.99, km / total) * 100)
        : Math.round(((lastDone + 1) / cps.length) * 100);
    const many = cps.length > 6;
    const dots = cps.map((c, i) => ({ label: i === cps.length - 1 ? 'Puncak' : many ? `P${i + 1}` : `Pos ${i + 1}`, state: c.status === 'next' ? 'next' : c.status }));
    const nx = prog.next;
    let left = 'Saatnya turun dengan aman';
    if (nx) {
      const parts = [];
      if (nx.distanceKm != null) parts.push(`± ${decimal(Math.max(0, nx.distanceKm - km))} km lagi`);
      if (nx.estimatedAt) parts.push(`perkiraan tiba ${hhmm(new Date(nx.estimatedAt))}`);
      left = parts.join(' · ') || `${decimal(nx.elevationMdpl, 0)} mdpl`;
    }
    return { pct, dots, next: nx ? `${nx.name} · ${decimal(nx.elevationMdpl, 0)} mdpl` : 'Semua pos sudah dilewati', left, checkpoint: nx };
  }

  // 2) Pendakian aktif tanpa data pos: perkiraan dari jarak GPS.
  if (trip && trip.status === 'active') {
    const stops = isRinjani(trip.mountain) ? routeStops.slice(1) : five.map((_, i) => ({ km: ((i + 1) / 5) * 10, name: five[i] }));
    const total = stops[stops.length - 1].km;
    const km = trip.distanceKm();
    const reached = stops.filter((st) => st.km <= km).length;
    const nx = stops[reached];
    return {
      pct: Math.max(0, Math.min(100, Math.round((km / total) * 100))),
      dots: fromCount(reached),
      next: nx ? `${five[reached]}${isRinjani(trip.mountain) ? ` · ${nx.name}` : ''}` : 'Puncak tercapai',
      left: nx ? `± ${decimal(Math.max(0, nx.km - km))} km lagi dari lokasimu` : 'Saatnya turun dengan aman',
    };
  }

  // 3) Baru direncanakan.
  if (trip) {
    return { pct: 0, dots: fromCount(0), next: `Basecamp · ${via(trip.trailName)}`, left: 'Tekan Mulai Pendakian saat berangkat' };
  }

  // 4) Belum ada pendakian: contoh dari desain.
  return { demo: true, pct: 67, dots: fromCount(3), next: 'Pos 4 · Plawangan Sembalun', left: '± 1,8 km lagi dari lokasimu' };
}