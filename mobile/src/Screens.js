import React, { useEffect, useState } from 'react';
import { View, Image, TouchableOpacity, TextInput, StyleSheet, Alert } from 'react-native';
import { G, F, tc, themed } from './theme';
import { useApp } from './store';
import { api } from './api';
import { T, Icon, Eyebrow, Screen, OutlineButton } from './ui';
import TrailMap from './TrailMap';
import { Home } from './design/Home';
import { WellnessHeading, HealthCard, WeatherCard } from './design/Wellness';
import { RouteExplorer } from './design/RouteExplorer';
import { GearCalculator } from './design/GearCalculator';
import { decimal } from './design/expedition';
import { mountainInfo, isRinjani } from './design/mountainInfo';

// Lima tab utama sesuai menu desain:
// Ringkasan · Peta Jalur · Monitor Kesehatan · Kalkulator Starterpack · Direktori Gunung
export { Home };

// Gunung yang sedang "dipakai": pendakian aktif/rencana -> gunung terpilih -> Rinjani.
function useCurrentMountain() {
  const { activeTrip, plannedTrip, mountains, findMountain, selectedMountainId } = useApp();
  const trip = activeTrip || plannedTrip;
  return (trip && trip.mountain)
    || (selectedMountainId && findMountain && findMountain(selectedMountainId))
    || mountains.find(isRinjani) || mountains[0] || null;
}

// Pos jalur untuk peta GPS: dari progres pendakian aktif, atau dari GET /mountains/{id}/trails.
function useCheckpoints(mountain, trip) {
  const [trail, setTrail] = useState(null);
  const id = mountain && /^\d+$/.test(String(mountain.id)) ? String(mountain.id) : null;
  const tripCps = trip && trip.progress && Array.isArray(trip.progress.checkpoints) ? trip.progress.checkpoints : null;
  useEffect(() => {
    if (!id || tripCps) { setTrail(null); return undefined; }
    let alive = true;
    api.trails(id).then((list) => {
      if (!alive || !Array.isArray(list)) return;
      const want = trip ? list.find((t) => t.name === trip.trailName) : null;
      setTrail(want || list.find((t) => Array.isArray(t.checkpoints) && t.checkpoints.length) || list[0] || null);
    }).catch(() => { if (alive) setTrail(null); });
    return () => { alive = false; };
  }, [id, trip && trip.trailName, !!tripCps]);
  const cps = (tripCps || (trail && trail.checkpoints) || []).filter((c) => c.latitude != null && c.longitude != null)
    .map((c) => ({ ...c, status: c.status || 'next' }));
  const basecamp = trail && trail.basecampLat != null ? { latitude: trail.basecampLat, longitude: trail.basecampLng, name: trail.basecampName || 'Basecamp' } : null;
  return { checkpoints: cps, basecamp, trailName: (trip && trip.trailName) || (trail && trail.name) || null };
}

export function Maps() {
  const { activeTrip, plannedTrip } = useApp();
  const trip = activeTrip || plannedTrip;
  const m = useCurrentMountain();
  const { checkpoints, basecamp, trailName } = useCheckpoints(m, activeTrip || plannedTrip);
  const summit = m && Number.isFinite(m.latitude) ? { latitude: m.latitude, longitude: m.longitude, name: `Puncak ${m.name}` } : null;
  return (
    <Screen title="Peta Jalur" contentStyle={{ paddingHorizontal: 16, paddingTop: 25 }}>
      {m && (
        <View style={s.gpsCard}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <Eyebrow s={6} ls={1.1}>{activeTrip ? 'PETA GPS · PENDAKIAN AKTIF' : 'PETA GPS'}</Eyebrow>
              <T f="serif" s={22} lh={30} c={G.text2} style={{ marginTop: 6 }}>{trailName || m.name}</T>
              <T s={9} lh={13.5} c={tc('#94A085')}>
                {checkpoints.length ? `${checkpoints.length} pos` : 'Lokasi puncak'}{activeTrip ? ` · ${activeTrip.trackPoints().length} titik GPS` : ''}
              </T>
            </View>
            {trip && <View style={s.badge}><T s={8} lh={12} c={tc('#53703E')}>{activeTrip ? 'Aktif' : 'Direncanakan'}</T></View>}
          </View>
          <TrailMap
            style={{ height: 260, borderRadius: 10, marginTop: 12 }}
            checkpoints={checkpoints}
            basecamp={basecamp}
            summit={summit}
            track={activeTrip ? activeTrip.locations : []}
            showUser={!!activeTrip}
          />
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 10, flexWrap: 'wrap' }}>
            {[['Jalur rencana', G.fern, 'dash'], ['Jejak GPS', G.gold, 'line'], ['Pos selesai', tc('#6E9B4F'), 'dot'], ['Pos berikutnya', G.danger, 'dot']].map(([l, c, k]) => (
              <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <View style={k === 'dot' ? { width: 7, height: 7, borderRadius: 4, backgroundColor: c } : { width: 14, height: 3, borderRadius: 2, backgroundColor: c, opacity: k === 'dash' ? 0.7 : 1 }} />
                <T s={8} c={tc('#8F9E80')}>{l}</T>
              </View>
            ))}
          </View>
        </View>
      )}
      <View style={{ marginTop: m ? 26 : 0 }}>
        <RouteExplorer />
      </View>
    </Screen>
  );
}

export function Health() {
  const { activeTrip, health, measureNow, loadHealth } = useApp();
  const m = useCurrentMountain();
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const measure = async () => {
    setBusy(true);
    try { await measureNow(); } catch (e) { Alert.alert('Gagal mengukur', e.message); } finally { setBusy(false); }
  };
  const onRefresh = async () => {
    setRefreshing(true);
    try { if (loadHealth) await loadHealth(); } finally { setRefreshing(false); }
  };
  return (
    <Screen title="Monitor Kesehatan" onRefresh={onRefresh} refreshing={refreshing}>
      <WellnessHeading style={{ marginTop: 0 }} />
      <HealthCard />
      {activeTrip ? (
        <OutlineButton icon="pulse" label={busy ? 'Mengukur...' : 'Ukur Sekarang'} onPress={busy ? undefined : measure} style={{ marginTop: 12, opacity: busy ? 0.6 : 1 }} />
      ) : (
        <T s={9} lh={14} c={tc('#9BA58E')} style={{ marginTop: 10 }}>Pengukuran otomatis berjalan saat pendakian aktif.</T>
      )}
      {health && health.error ? <T s={9} lh={14} c={G.gold} style={{ marginTop: 8 }}>Server: {health.error}</T> : null}
      {health && health.steps != null ? <T s={9} lh={14} c={tc('#9BA58E')} style={{ marginTop: 6 }}>Pedometer: {health.steps} langkah sejak pendakian dimulai</T> : null}
      <WeatherCard mountain={m} />
    </Screen>
  );
}

export function Starterpack() {
  return (
    <Screen title="Kalkulator Starterpack" contentStyle={{ paddingHorizontal: 16, paddingTop: 25 }}>
      <GearCalculator />
    </Screen>
  );
}

export function Mount({ navigation }) {
  const { mountains, activeTrip, plannedTrip, selectMountain, loadMountains, mountainsState } = useApp();
  const [q, setQ] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const current = activeTrip || plannedTrip;
  const list = mountains.filter((m) => m.name.toLowerCase().includes(q.trim().toLowerCase()));
  const onRefresh = async () => {
    setRefreshing(true);
    try { if (loadMountains) await loadMountains(); } catch (e) { /* pesan tampil di bawah */ } finally { setRefreshing(false); }
  };
  const open = (m, isCurrent) => {
    if (selectMountain) selectMountain(m.id);
    if (isCurrent) navigation.navigate('Home');
    else navigation.navigate('PlanHike', { mountainId: m.id });
  };
  return (
    <Screen title="Direktori Gunung" onRefresh={onRefresh} refreshing={refreshing}>
      <Eyebrow s={6} ls={1.1}>TEMUKAN PETUALANGAN BERIKUTNYA</Eyebrow>
      <T f="serif" s={30} lh={45} c={G.text2} style={{ marginVertical: 10 }}>Direktori Gunung</T>
      <View style={s.search}>
        <TextInput value={q} onChangeText={setQ} placeholder="Cari nama gunung..." placeholderTextColor={tc('#A5AF98')} style={s.input} />
      </View>
      {list.map((m) => {
        const isCurrent = current && String(current.mountain.id) === String(m.id);
        return (
          <TouchableOpacity key={m.id} style={s.row} onPress={() => open(m, isCurrent)}>
            {m.imageUrl
              ? <Image source={{ uri: m.imageUrl }} style={s.thumb} />
              : <Icon name="mountain" size={20} color={tc('#78946B')} />}
            <View style={{ flex: 1 }}>
              <T f="bold" s={13} c={G.text2}>{m.name}</T>
              <T s={10} lh={15} c={tc('#94A086')} style={{ marginTop: 5 }}>
                {mountainInfo(m).short} · {decimal(m.elevationMdpl, 0)} mdpl
              </T>
            </View>
            <T s={9} lh={13.5} c={isCurrent ? G.fern : tc('#8C9D78')}>{isCurrent ? (activeTrip ? 'Aktif' : 'Direncanakan') : 'Jelajahi'}</T>
          </TouchableOpacity>
        );
      })}
      {list.length === 0 && <T s={12} lh={21.6} c={tc('#8D9987')} style={{ marginTop: 16 }}>Tidak ada gunung yang ditemukan.</T>}
      {mountainsState && mountainsState.error ? (
        <T s={9} lh={14} c={G.gold} style={{ marginTop: 14 }}>Daftar dari data cadangan. Server: {mountainsState.error}. Tarik ke bawah untuk mencoba lagi.</T>
      ) : null}
    </Screen>
  );
}

const s = themed(() => ({
  gpsCard: { backgroundColor: tc('#fff'), borderWidth: 1, borderColor: tc('#E0E7D5'), borderRadius: 12, padding: 16 },
  badge: { backgroundColor: tc('#EEF4E2'), borderRadius: 4, paddingHorizontal: 7, paddingVertical: 3 },
  search: { borderWidth: 1, borderColor: tc('#D9E1D0'), borderRadius: 7, paddingHorizontal: 12, marginVertical: 10 },
  input: { height: 45.5, fontFamily: F.regular, fontSize: 13, color: G.text2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: tc('#E6ECDE') },
  thumb: { width: 40, height: 40, borderRadius: 8, backgroundColor: G.sageSoft },
}));