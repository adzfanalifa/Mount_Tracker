import React, { useEffect, useState } from 'react';
import { View, Image, StyleSheet } from 'react-native';
import { G, tc, themed } from '../theme';
import { useApp } from '../store';
import { T, Icon, Eyebrow } from '../ui';

// Bagian "Status Kesehatan" + "Cuaca Puncak" dari desain.
// - Kesehatan: memakai data terakhir dari backend (store.health.latest). Jika belum ada, tampil contoh dari desain.
// - Cuaca: GET /weather?mountainId= (Open-Meteo lewat backend). Jika gagal/offline, tampil contoh dari desain.

const IMG = {
  partly: require('../../assets/design/weather-partly.png'),
  windy: require('../../assets/design/weather-windy.png'),
  cloudy: require('../../assets/design/weather-cloudy.png'),
  rain: require('../../assets/design/weather-rain.png'),
};
// ikon dari backend (WeatherController) -> gambar desain
const ICON_IMG = { sunny: 'partly', 'partly-sunny': 'partly', cloudy: 'cloudy', 'cloud-outline': 'cloudy', snow: 'cloudy', rainy: 'rain', thunderstorm: 'rain' };
const imgFor = (icon) => IMG[ICON_IMG[icon] || 'cloudy'];

// Fungsi (bukan konstanta) supaya warnanya dibaca ulang saat tema berganti.
const DEMO_HEALTH = () => [
  ['heart', 'Detak Jantung', '148', 'bpm', 'Zona Aerobik', G.heart, tc('#91A179'), tc('#A4B492'), 0.65],
  ['drop', 'Hidrasi', '72', '%', 'Minum Segera', tc('#85A28E'), G.gold, tc('#BFB087'), 0.72],
  ['oxygen', 'SpO2', '96', '%', 'Normal', tc('#8A977C'), tc('#91A179'), tc('#91AD9B'), 0.96],
  ['fire', 'Kalori', '1.840', 'kkal', 'Target 3.200 kkal', tc('#8A977C'), tc('#91A179'), tc('#B6AD92'), 0.58],
];
const DEMO_FORECAST = [
  ['Saat Ini', '28°', IMG.partly], ['12.00', '29°', IMG.partly], ['15.00', '24°', IMG.windy], ['18.00', '20°', IMG.partly],
  ['21.00', '18°', IMG.cloudy], ['00.00', '14°', IMG.rain], ['03.00', '10°', IMG.rain],
];
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const num = (v) => (v == null || Number.isNaN(Number(v)) ? null : Number(v));
const fmtInt = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// Ubah data kesehatan backend menjadi 4 kotak desain.
function healthTiles(h) {
  const bpm = num(h.bpm);
  const temp = num(h.temperatureC);
  const spo2 = num(h.spo2);
  const cal = num(h.calories);
  const steps = num(h.steps);
  return [
    ['heart', 'Detak Jantung', bpm != null ? fmtInt(bpm) : '-', 'bpm',
      bpm == null ? 'Belum terukur' : bpm < 100 ? 'Santai' : bpm < 150 ? 'Zona Aerobik' : 'Intens, atur napas',
      G.heart, bpm != null && bpm >= 150 ? G.gold : tc('#91A179'), tc('#A4B492'), clamp01((bpm || 0) / 185)],
    ['drop', 'Suhu Tubuh', temp != null ? String(temp).replace('.', ',') : '-', '°C',
      temp == null ? 'Belum terukur' : temp >= 37.5 ? 'Agak tinggi' : temp < 36 ? 'Agak rendah' : 'Normal',
      tc('#85A28E'), temp != null && (temp >= 37.5 || temp < 36) ? G.gold : tc('#91A179'), tc('#BFB087'), clamp01(((temp || 35) - 35) / 3)],
    ['oxygen', 'SpO2', spo2 != null ? fmtInt(spo2) : '-', '%',
      spo2 == null ? 'Belum terukur' : spo2 >= 94 ? 'Normal' : spo2 >= 90 ? 'Waspada' : 'Rendah, istirahat',
      tc('#8A977C'), spo2 != null && spo2 < 94 ? G.gold : tc('#91A179'), tc('#91AD9B'), clamp01((spo2 || 0) / 100)],
    cal != null
      ? ['fire', 'Kalori', fmtInt(cal), 'kkal', steps != null ? `${fmtInt(steps)} langkah` : 'Dari tanjakan', tc('#8A977C'), tc('#91A179'), tc('#B6AD92'), clamp01(cal / 3200)]
      : ['fire', 'Langkah', steps != null ? fmtInt(steps) : '-', '', steps != null ? 'Dari pedometer HP' : 'Belum terukur', tc('#8A977C'), tc('#91A179'), tc('#B6AD92'), clamp01((steps || 0) / 20000)],
  ];
}

export function WellnessHeading({ style }) {
  return (
    <View style={[{ marginTop: 30, marginBottom: 20 }, style]}>
      <Eyebrow>SEIMBANG DI SETIAP LANGKAH</Eyebrow>
      <T f="serif" s={27} lh={29.7} ls={-0.4} style={{ marginTop: 9, maxWidth: 250 }}>Jaga ritme. Nikmati perjalanan.</T>
    </View>
  );
}

function SectionHeading({ title, sub, right }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <View style={{ flex: 1 }}>
        <T f="serif" s={26} lh={39}>{title}</T>
        <T s={10} lh={15} c={tc('#93A084')} style={{ marginTop: 5 }}>{sub}</T>
      </View>
      {right}
    </View>
  );
}

export function HealthCard() {
  const { health } = useApp();
  const latest = health && health.latest;
  const tiles = latest ? healthTiles(latest) : DEMO_HEALTH();
  const spo2 = latest ? num(latest.spo2) : 96;
  const bpm = latest ? num(latest.bpm) : 148;
  const good = (spo2 == null || spo2 >= 94) && (bpm == null || bpm < 160);
  const at = latest && latest.recordedAt ? new Date(latest.recordedAt) : null;
  const pad = (n) => String(n).padStart(2, '0');
  return (
    <View style={w.card}>
      <SectionHeading
        title="Status Kesehatan"
        sub={latest ? `Diperbarui ${at ? `${pad(at.getHours())}.${pad(at.getMinutes())}` : 'baru saja'}` : 'Tetap seimbang di setiap langkah.'}
        right={(
          <View style={[w.statusPill, !good && { backgroundColor: tc('#F7F4E8') }]}>
            <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: good ? tc('#839F5F') : G.gold }} />
            <T s={9} lh={13.5} c={good ? tc('#78935B') : G.gold}>{good ? 'Kondisi baik' : 'Perlu istirahat'}</T>
          </View>
        )}
      />
      <View style={w.healthGrid}>
        {tiles.map(([icon, label, value, unit, note, iconColor, noteColor, barColor, pct]) => (
          <View key={label} style={w.healthItem}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Icon name={icon} size={17} color={iconColor} />
              <T s={10} lh={15} c={tc('#8A977C')}>{label}</T>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 12 }}>
              <T s={30} lh={45} ls={-0.7}>{value}</T>
              {unit ? <T s={10} lh={15} c={tc('#99A18B')}> {unit}</T> : null}
            </View>
            <T s={9} lh={13.5} c={noteColor} style={{ marginTop: 3 }}>{note}</T>
            <View style={w.miniTrack}><View style={{ width: `${pct * 100}%`, height: 3, backgroundColor: barColor, borderRadius: 5 }} /></View>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 20 }}>
        <Icon name="leaf" size={15} color={tc('#9BA58E')} />
        <T s={9} lh={13.5} c={tc('#9BA58E')} style={{ flex: 1 }}>
          {latest
            ? (latest.isSimulated ? 'Detak, SpO2 & suhu adalah simulasi (HP tidak punya sensornya). Langkah dari pedometer.' : 'Dengarkan tubuhmu, bukan hanya tujuanmu.')
            : 'Data contoh. Data asli muncul otomatis saat pendakian aktif.'}
        </T>
      </View>
    </View>
  );
}

// Cuaca per gunung dari backend.
export function useWeather(mountain) {
  const { weather } = useApp();
  const [state, setState] = useState({ data: null, error: null, loading: false });
  const id = mountain && /^\d+$/.test(String(mountain.id)) ? String(mountain.id) : null;
  const lat = mountain && Number.isFinite(mountain.latitude) ? mountain.latitude : null;
  const lng = mountain && Number.isFinite(mountain.longitude) ? mountain.longitude : null;
  useEffect(() => {
    if (!weather || (!id && lat == null)) { setState({ data: null, error: null, loading: false }); return undefined; }
    let alive = true;
    setState((s) => ({ ...s, loading: true }));
    weather(id ? { mountainId: id, hours: 24 } : { lat, lng, hours: 24 })
      .then((d) => { if (alive) setState({ data: d, error: null, loading: false }); })
      .catch((e) => { if (alive) setState({ data: null, error: e.message, loading: false }); });
    return () => { alive = false; };
  }, [id, lat, lng]);
  return state;
}

export function WeatherCard({ mountain, place }) {
  const { data } = useWeather(mountain);
  const cur = data && data.current;
  const hourly = (data && data.hourly) || [];
  const label = place || (mountain ? `${mountain.name} · ${fmtInt(mountain.elevationMdpl || 0)} mdpl` : 'Rinjani · 3.726 mdpl');

  let temp = '28';
  let desc = 'Cerah berawan';
  let icon = IMG.partly;
  let wind = '12 km/h';
  let hum = '64% kelembapan';
  let forecast = DEMO_FORECAST;
  let advice = ['Siapkan lapisan hangat', 'Suhu menurun malam ini. Tetap hangat dan perhatikan kondisi jalur.'];
  if (cur) {
    temp = cur.temperatureC != null ? String(Math.round(cur.temperatureC)) : '-';
    desc = cur.description || '-';
    icon = imgFor(cur.icon);
    wind = cur.windKmh != null ? `${Math.round(cur.windKmh)} km/h` : '- km/h';
    hum = cur.humidity != null ? `${Math.round(cur.humidity)}% kelembapan` : '- kelembapan';
    const picks = [0, 3, 6, 9, 12, 15, 18].map((i) => hourly[i]).filter(Boolean);
    if (picks.length) {
      forecast = picks.map((h, i) => [i === 0 ? 'Saat Ini' : `${String(h.time).slice(11, 13)}.00`, h.temperatureC != null ? `${Math.round(h.temperatureC)}°` : '-', imgFor(h.icon)]);
    }
    const rain = hourly.slice(0, 12).some((h) => (h.precipitationProbability || 0) >= 60);
    const minT = Math.min(...hourly.map((h) => (h.temperatureC == null ? 99 : h.temperatureC)));
    if (rain) advice = ['Siapkan jas hujan', 'Peluang hujan tinggi dalam 12 jam ke depan. Lindungi perlengkapan dan perhatikan jalur licin.'];
    else if (minT < 15) advice = ['Siapkan lapisan hangat', `Suhu turun hingga ${Math.round(minT)}°. Tetap hangat dan perhatikan kondisi jalur.`];
    else advice = ['Cuaca bersahabat', 'Tetap pantau perubahan cuaca dan bawa air yang cukup.'];
  }

  return (
    <View style={[w.card, { marginTop: 15 }]}>
      <SectionHeading
        title="Cuaca Puncak"
        sub={label}
        right={<View style={w.live}><T s={9} lh={13.5} c={tc('#8C9784')}>{cur ? 'Hari ini' : 'Contoh'}</T></View>}
      />
      <View style={w.current}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
            <T s={65} lh={78} ls={-3}>{temp}</T>
            <T s={38} lh={45.6} ls={-3}>°</T>
          </View>
          <T s={12} lh={18} c={tc('#8B9681')} style={{ marginTop: 20, flexShrink: 1 }}>{desc}</T>
        </View>
        <Image source={icon} style={{ width: 70, height: 70 }} />
      </View>
      <View style={{ flexDirection: 'row', gap: 23, marginTop: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Icon name="wind" size={14} color={tc('#97A18D')} /><T s={10} lh={15} c={tc('#97A18D')}>{wind}</T></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Icon name="drop" size={14} color={tc('#97A18D')} /><T s={10} lh={15} c={tc('#97A18D')}>{hum}</T></View>
      </View>
      <View style={w.forecast}>
        {forecast.map(([time, t, img], i) => (
          <View key={`${time}${i}`} style={[w.fc, i === 0 && { backgroundColor: tc('#EAF0DF') }]}>
            <T s={8} lh={12} c={tc('#8F9A84')} numberOfLines={1}>{time}</T>
            <Image source={img} style={{ width: 28, height: 28 }} />
            <T f="medium" s={12} lh={18}>{t}</T>
          </View>
        ))}
      </View>
      <View style={w.advice}>
        <Icon name="wind" size={18} color={tc('#97A784')} />
        <View style={{ flex: 1 }}>
          <T f="medium" s={11} lh={16.5} c={tc('#7E8F6C')}>{advice[0]}</T>
          <T s={9} lh={15.3} c={tc('#A1A991')} style={{ marginTop: 3 }}>{advice[1]}</T>
        </View>
      </View>
      {!cur && <T s={8} lh={12} c={tc('#A3AD96')} style={{ marginTop: 10 }}>Data contoh. Cuaca asli tampil saat server terhubung.</T>}
    </View>
  );
}

const w = themed(() => ({
  card: { backgroundColor: G.surface, borderWidth: 1, borderColor: G.border, borderRadius: 14, paddingVertical: 23, paddingHorizontal: 20 },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: tc('#F1F5E9'), borderRadius: 20, paddingVertical: 5, paddingHorizontal: 7 },
  healthGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 23 },
  healthItem: { width: '47.9%', flexGrow: 1, backgroundColor: tc('#FAFBF7'), borderWidth: 1, borderColor: tc('#E9EDDF'), borderRadius: 9, padding: 16 },
  miniTrack: { height: 3, backgroundColor: tc('#E8EDDF'), borderRadius: 5, marginTop: 13, overflow: 'hidden' },
  live: { borderWidth: 1, borderColor: tc('#E6EADD'), borderRadius: 5, paddingVertical: 6, paddingHorizontal: 10 },
  current: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20 },
  forecast: { flexDirection: 'row', gap: 5, marginTop: 24, paddingTop: 14, borderTopWidth: 1, borderTopColor: tc('#EDF0E7') },
  fc: { flex: 1, alignItems: 'center', gap: 10, paddingVertical: 11, borderRadius: 7 },
  advice: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', backgroundColor: tc('#F7F8F1'), borderRadius: 7, padding: 14, marginTop: 20 },
}));