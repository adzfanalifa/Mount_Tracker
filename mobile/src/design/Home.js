import React, { useState } from 'react';
import { View, Image, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Ellipse } from 'react-native-svg';
import { G, tc, themed } from '../theme';
import { useApp } from '../store';
import { T, Icon, Eyebrow, Screen, Sheet, OutlineButton } from '../ui';
import { WellnessHeading, HealthCard, WeatherCard } from './Wellness';
import { decimal } from './expedition';
import { mountainInfo, heroSource, isRinjani, via } from './mountainInfo';
import { progressOf } from './progress';

const SOS = require('../../assets/design/sos.png');
const pad = (n) => String(n).padStart(2, '0');

export function Home({ navigation }) {
  const { activeTrip, plannedTrip, startTrip, finishTrip, cancelTrip, checkin, user, mountains, findMountain, selectedMountainId, refreshAll } = useApp();
  const [sheet, setSheet] = useState(null);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const trip = activeTrip || plannedTrip;
  const m = (trip && trip.mountain)
    || (selectedMountainId && findMountain && findMountain(selectedMountainId))
    || mountains.find(isRinjani) || mountains[0]
    || { id: null, name: 'Rinjani', elevationMdpl: 3726 };
  const info = mountainInfo(m);
  const hero = heroSource(m);
  const prog = progressOf(trip);
  const gpsLive = !!(activeTrip && activeTrip.lastKnownLocation());
  const overdue = activeTrip ? activeTrip.isOverdue() : false;
  const firstName = String((user && user.name) || 'Pendaki').split(/\s+/)[0].toUpperCase();

  const run = async (fn, title) => {
    setBusy(true);
    try { return await fn(); } catch (e) { Alert.alert(title, e.message); return undefined; } finally { setBusy(false); }
  };
  const onRefresh = async () => {
    setRefreshing(true);
    try { if (refreshAll) await refreshAll(); } finally { setRefreshing(false); }
  };

  // statistik: data GPS asli saat pendakian aktif, contoh dari desain jika belum ada
  let stats = [
    ['route', 'Jarak', '14,2', 'km', 'dari total 21,2 km'],
    ['clock', 'Waktu', '6:43', 'jam', 'Mulai pukul 04.17 WITA'],
    ['speed', 'Kecepatan', '2,1', 'km/h', 'Langkah yang konsisten'],
  ];
  if (activeTrip) {
    const min = activeTrip.durationMinutes();
    const mv = activeTrip.movingMinutes();
    const km = activeTrip.distanceKm();
    const st = activeTrip.startedAt;
    stats = [
      ['route', 'Jarak', decimal(km), 'km', isRinjani(m) ? 'dari total 21,2 km' : 'tercatat dari GPS'],
      ['clock', 'Waktu', `${Math.floor(min / 60)}:${pad(min % 60)}`, 'jam', st ? `Mulai pukul ${pad(st.getHours())}.${pad(st.getMinutes())}` : '-'],
      ['speed', 'Kecepatan', decimal(mv > 0 ? km / (mv / 60) : 0), 'km/h', 'Rata-rata saat bergerak'],
    ];
  }

  const onStart = () => run(async () => {
    const ok = await startTrip(trip);
    if (!ok) Alert.alert('Lokasi tidak tersedia', 'Pendakian tetap dimulai, tetapi posisimu belum bisa dicatat. Cek izin dan GPS di Profil → Status Sistem.');
  }, 'Tidak bisa memulai');
  const onFinish = () => Alert.alert('Akhiri pendakian?', trip.trailName, [
    { text: 'Batal', style: 'cancel' }, { text: 'Akhiri', onPress: () => run(() => finishTrip(trip), 'Gagal mengakhiri') },
  ]);
  const onCancel = () => Alert.alert('Batalkan rencana?', trip.trailName, [
    { text: 'Tidak', style: 'cancel' }, { text: 'Batalkan', style: 'destructive', onPress: () => run(() => cancelTrip(trip), 'Gagal membatalkan') },
  ]);
  const cp = prog.checkpoint;
  const onCheckin = () => Alert.alert(`Check-in di ${cp.name}?`, 'Tandai bahwa rombongan sudah sampai di pos ini.', [
    { text: 'Batal', style: 'cancel' },
    { text: 'Check-in', onPress: () => run(async () => { await checkin(cp.id); Alert.alert('Check-in tercatat', cp.name); }, 'Check-in gagal') },
  ]);

  const pill = activeTrip ? 'Pendakian Aktif' : plannedTrip ? 'Pendakian Direncanakan' : 'Contoh Pendakian';

  return (
    <Screen title="Ringkasan" onBell={() => setSheet('notif')} onRefresh={onRefresh} refreshing={refreshing}>
      {/* judul halaman */}
      <View style={h.heading}>
        <View style={{ flexShrink: 1, width: 250 }}>
          <Eyebrow>SELAMAT DATANG KEMBALI, {firstName}</Eyebrow>
          <T f="serif" s={32} lh={33.6} ls={-1.25} style={{ marginTop: 10 }}>Setiap langkah,</T>
          <T f="serifItalic" s={32} lh={33.6} ls={-1.25} c={G.fernSoft} style={{ marginTop: 3 }}>lebih dekat.</T>
          <T s={10} lh={18} c={G.mute} style={{ marginTop: 13 }}>Pantau perjalananmu. Temukan ketenangan di ketinggian.</T>
        </View>
        <TouchableOpacity style={h.explore} onPress={() => navigation.navigate('Mount')} accessibilityLabel="Temukan gunung">
          <Icon name="mountain" size={20} color={tc('#54713E')} />
        </TouchableOpacity>
      </View>

      {overdue && (
        <TouchableOpacity style={h.overdue} onPress={() => navigation.navigate('Emergency')}>
          <Icon name="clock" size={16} color={G.clay} />
          <T f="medium" s={10} lh={15} c={G.clay} style={{ flex: 1 }}>Melewati estimasi waktu turun. Ketuk jika butuh bantuan.</T>
        </TouchableOpacity>
      )}

      {/* kartu hero */}
      <View style={h.hero}>
        <Image source={hero.source} style={[h.heroImg, hero.mirrored && { transform: [{ scaleX: -1 }] }]} resizeMode="cover" />
        <LinearGradient
          colors={['rgba(16,44,33,0.27)', 'rgba(16,44,33,0.063)', 'rgba(21,61,48,0.46)', 'rgba(16,43,32,0.96)']}
          locations={[0, 0.2, 0.61, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View style={h.heroTop}>
          <View style={h.activePill}>
            <View style={h.limeDot} />
            <T s={9} lh={13.5} c={'#fff'}>{pill}</T>
          </View>
          <View style={h.gps}>
            <View style={[h.gpsDot, !gpsLive && activeTrip && { backgroundColor: '#E3B38D' }]} />
            <T s={7} lh={10.5} ls={0.7} c={'#fff'}>GPS · {gpsLive ? 'AKTIF' : 'DEMO'}</T>
          </View>
        </View>
        <View style={h.heroContent}>
          <T s={8} lh={12} ls={1.8} c={'#E0E8DA'} numberOfLines={1}>{info.park}</T>
          <T f="serif" s={82} lh={79.5} ls={-3} c={'#fff'} numberOfLines={1} adjustsFontSizeToFit style={{ marginTop: 10, marginBottom: 17 }}>
            {m.name}<T f="serif" s={82} c={'#CFDF9E'}>.</T>
          </T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name="pin" size={15} color={'#E0E5D6'} />
            <T s={9} lh={13.5} c={'#E0E5D6'} numberOfLines={1} style={{ flexShrink: 1 }}>{info.region}</T>
            <T s={9} c={'rgba(224,229,214,0.5)'} style={{ paddingHorizontal: 3 }}>•</T>
            <T s={9} lh={13.5} c={'#E0E5D6'}>{decimal(m.elevationMdpl || 0, 0)} mdpl</T>
          </View>
          <View style={h.heroBottom}>
            <T s={9} lh={13.5} c={'#ADC1A7'} style={{ flex: 1 }} numberOfLines={1}>
              Jalur pendakian <T f="medium" s={9} c={'#fff'}>{trip ? via(trip.trailName) : via(m.trails && m.trails[0]) || 'via Sembalun'}</T>
            </T>
            <TouchableOpacity onPress={() => navigation.navigate('Maps')} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <T s={10} lh={15} c={G.limeText}>Jelajahi jalur</T>
              <Icon name="arrow" size={18} color={G.limeText} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* kartu progres menuju puncak */}
      <View style={h.progress}>
        <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
          {Array.from({ length: 14 }, (_, i) => (
            <Ellipse key={i} cx="135%" cy="-10%" rx={30 + i * 40} ry={30 + i * 40} stroke={tc('#B9C9A2')} strokeOpacity={0.17} strokeWidth={1} fill="none" />
          ))}
        </Svg>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <T f="serif" s={26} lh={39}>Menuju puncak</T>
          <Icon name="mountain" size={20} color={tc('#8BA176')} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 18, gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', flex: 1 }}>
            <T s={62} lh={62} ls={-4}>{prog.pct}</T>
            <T s={27} lh={27} ls={-1} style={{ marginBottom: 4 }}>%</T>
          </View>
          <T s={10} lh={17} c={tc('#8A9A79')}>
            {prog.pct >= 100 ? 'Puncak tercapai.\nSaatnya turun dengan aman.' : 'Selangkah lagi menuju\ncerita yang luar biasa.'}
          </T>
        </View>
        <View style={{ marginTop: 20 }}>
          <View style={h.track}><View style={[h.trackFill, { width: `${prog.pct}%` }]} /></View>
          <View style={h.labels}>
            {prog.dots.map((d, i) => {
              const reached = d.state !== 'next';
              const current = d.state === 'current';
              return (
                <View key={`${d.label}${i}`} style={{ alignItems: 'center', gap: 11 }}>
                  <View style={[h.cp, reached && { backgroundColor: G.fern }, current && h.cpCurrent]}>
                    {reached && !current ? <Icon name="check" size={8} color={tc('#fff')} strokeWidth={2.4} /> : null}
                  </View>
                  <T s={9} lh={13.5} c={reached ? tc('#5C763F') : tc('#A0AC91')}>{d.label}</T>
                </View>
              );
            })}
          </View>
        </View>
        <View style={h.next}>
          <View style={h.nextIcon}><Icon name="pin" size={19} color={tc('#718B54')} /></View>
          <View style={{ flex: 1 }}>
            <T s={7} lh={10.5} ls={1} c={tc('#8D9D7A')}>POS BERIKUTNYA</T>
            <T f="medium" s={11} lh={16.5} style={{ marginTop: 5 }}>{prog.next}</T>
            <T s={10} lh={15} c={tc('#889977')} style={{ marginTop: 5 }}>{prog.left}</T>
          </View>
        </View>
        {!trip && <OutlineButton icon="arrow" label="Buat Rencana Pendakian" onPress={() => navigation.navigate('PlanHike', m.id ? { mountainId: m.id } : undefined)} style={{ marginTop: 20 }} />}
        {trip && trip.status === 'planned' && (
          <>
            <OutlineButton icon="play" label={busy ? 'Memulai...' : 'Mulai Pendakian'} onPress={busy ? undefined : onStart} style={{ marginTop: 20, opacity: busy ? 0.6 : 1 }} />
            <TouchableOpacity onPress={onCancel} disabled={busy} style={{ alignSelf: 'center', marginTop: 10 }}><T s={9} c={tc('#8A9A79')}>Batalkan rencana</T></TouchableOpacity>
          </>
        )}
        {activeTrip && cp && (
          <OutlineButton icon="pin" label={busy ? 'Menyimpan...' : `Check-in di ${cp.name}`} onPress={busy ? undefined : onCheckin} style={{ marginTop: 20, opacity: busy ? 0.6 : 1 }} />
        )}
        {activeTrip && <OutlineButton icon="stop" label="Akhiri Pendakian" onPress={busy ? undefined : onFinish} style={{ marginTop: cp ? 10 : 20 }} />}
      </View>

      {/* statistik */}
      <View style={h.stats}>
        {stats.map(([icon, label, value, unit, note]) => (
          <View key={label} style={h.stat}>
            <View style={h.statIcon}><Icon name={icon} size={17} color={tc('#7C965C')} /></View>
            <View style={{ marginTop: 11 }}>
              <T s={10} lh={15} c={tc('#819073')}>{label}</T>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap' }}>
                <T s={26} lh={37.7} ls={-1}>{value}</T>
                <T s={9} lh={13} c={tc('#94A085')}> {unit}</T>
              </View>
              <T s={8} lh={12.8} c={tc('#96A089')}>{note}</T>
            </View>
          </View>
        ))}
      </View>

      <WellnessHeading />
      <HealthCard />
      <WeatherCard mountain={m} place={`${m.name} · ${decimal(m.elevationMdpl || 0, 0)} mdpl`} />

      {/* banner darurat */}
      <View style={h.safety}>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <View style={h.safetyIcon}><Image source={SOS} style={{ width: 25, height: 25, opacity: 0.5 }} /></View>
          <View style={{ flex: 1 }}>
            <T f="medium" s={10} lh={15} c={tc('#657B50')}>Petualangan aman, perjalanan nyaman.</T>
            <T s={9} lh={15.3} c={tc('#96A187')} style={{ marginTop: 5 }}>Gunakan sinyal darurat jika kamu membutuhkan pertolongan.</T>
          </View>
        </View>
        <OutlineButton trailing="arrow" label="Kirim Sinyal Darurat" color={G.clay} border={G.clayBorder} bg="transparent" onPress={() => navigation.navigate('Emergency')} style={{ marginTop: 16, height: 44.5, borderRadius: 6 }} />
      </View>

      <View style={h.footer}>
        <Icon name="leaf" size={13} color={G.mute3} />
        <T s={7} lh={11.2} c={G.mute3}>Take nothing but memories. Leave nothing but footprints.</T>
      </View>

      <Sheet visible={sheet === 'notif'} onClose={() => setSheet(null)}>
        <T f="serif" s={30} lh={45} c={G.text2} style={{ marginVertical: 10 }}>Notifikasi</T>
        {overdue && (
          <Notice icon="clock" title="Melewati estimasi turun" text="Kabari kontak daruratmu atau kirim sinyal darurat jika butuh bantuan." small="Pendakian aktif" />
        )}
        {plannedTrip && !activeTrip && (
          <Notice icon="mountain" title="Pendakian direncanakan" text={`${plannedTrip.trailName}. Tekan Mulai Pendakian saat berangkat.`} small="Rencana" />
        )}
        <Notice icon="drop" title="Waktunya minum air" text="Hidrasi 72%. Beristirahat sejenak dan jaga asupan cairanmu." small="Contoh pengingat · 11.00 WITA" />
      </Sheet>
    </Screen>
  );
}

export function Notice({ icon, title, text, small }) {
  return (
    <View style={h.notice}>
      <Icon name={icon} size={20} color={G.text2} />
      <View style={{ flex: 1 }}>
        <T f="bold" s={13} c={G.text2}>{title}</T>
        <T s={12} lh={21.6} c={tc('#7D8C73')} style={{ marginVertical: 7 }}>{text}</T>
        {small ? <T s={9} lh={13.5} c={tc('#99A48F')}>{small}</T> : null}
      </View>
    </View>
  );
}

const h = themed(() => ({
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 22, marginBottom: 25 },
  explore: { width: 57, height: 48, marginTop: 25, borderRadius: 28.5, backgroundColor: tc('#fff'), borderWidth: 1, borderColor: tc('#D6DECB'), alignItems: 'center', justifyContent: 'center' },
  overdue: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: tc('#F7F4E8'), borderWidth: 1, borderColor: G.clayBorder, borderRadius: 10, padding: 12, marginBottom: 15 },
  hero: { height: 380, borderRadius: 15, overflow: 'hidden', backgroundColor: '#1D3A2E' },
  heroImg: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  heroTop: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 22 },
  activePill: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(29,58,38,0.314)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.208)', borderRadius: 25, paddingVertical: 7, paddingHorizontal: 9 },
  limeDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: G.lime, shadowColor: tc('#D1E5AF'), shadowOpacity: 0.5, shadowRadius: 4 },
  gps: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(23,62,50,0.396)', borderRadius: 5, padding: 7 },
  gpsDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: G.lime },
  heroContent: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 24 },
  heroBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 23, paddingTop: 18, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.15)' },
  progress: { marginTop: 15, backgroundColor: G.sage, borderWidth: 1, borderColor: tc('#E0E7D4'), borderRadius: 14, padding: 23, overflow: 'hidden' },
  track: { height: 4, backgroundColor: G.sageLine, borderRadius: 10, marginHorizontal: 6, overflow: 'hidden' },
  trackFill: { height: 4, backgroundColor: G.fern, borderRadius: 10 },
  labels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -8.5 },
  cp: { width: 13, height: 13, borderRadius: 7, backgroundColor: G.sageLine, borderWidth: 2, borderColor: G.sage, alignItems: 'center', justifyContent: 'center' },
  cpCurrent: { backgroundColor: G.fern, shadowColor: tc('#A8BD8A'), shadowOpacity: 1, shadowRadius: 0, borderColor: tc('rgba(168,189,138,0.45)'), borderWidth: 3, width: 15, height: 15, borderRadius: 8, marginTop: -1 },
  next: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 22, paddingTop: 19, borderTopWidth: 1, borderTopColor: tc('#D7E0CA') },
  nextIcon: { width: 41, height: 41, borderRadius: 9, borderWidth: 1, borderColor: tc('#CBD8BB'), alignItems: 'center', justifyContent: 'center' },
  stats: { flexDirection: 'row', gap: 9, marginTop: 15 },
  stat: { flex: 1, backgroundColor: G.surface, borderWidth: 1, borderColor: G.border, borderRadius: 14, paddingVertical: 15, paddingHorizontal: 12 },
  statIcon: { width: 30, height: 35, borderRadius: 8, backgroundColor: G.sageSoft, alignItems: 'center', justifyContent: 'center' },
  safety: { marginTop: 15, backgroundColor: tc('#EEF1E6'), borderWidth: 1, borderColor: tc('#E2E4D5'), borderRadius: 10, padding: 18 },
  safetyIcon: { width: 39, height: 39, borderRadius: 10, backgroundColor: G.mint, alignItems: 'center', justifyContent: 'center' },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, marginTop: 29 },
  notice: { flexDirection: 'row', gap: 15, backgroundColor: tc('#EFF4E9'), borderRadius: 9, padding: 18, marginTop: 20 },
}));