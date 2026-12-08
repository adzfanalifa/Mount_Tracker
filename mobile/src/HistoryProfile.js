import React, { useMemo, useState } from 'react';
import { View, TouchableOpacity, StyleSheet, Modal, Pressable, Alert, TextInput } from 'react-native';
import Svg, { Defs, RadialGradient, Stop, Rect, Path, Polyline, Circle, G as SvgG } from 'react-native-svg';
import { G, F, tc, themed, useTheme } from './theme';
import { useApp } from './store';
import { T, Icon, Eyebrow, Screen, TopBar as BaseTopBar, initials, SolidButton, OutlineButton } from './ui';
import { Metrics } from './design/RouteExplorer';

// ------------------------------------------------------------------ format
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const pad = (n) => String(n).padStart(2, '0');
export const fmtShort = (d) => `${d.getDate()} ${BLN[d.getMonth()]}, ${d.getFullYear()}`;
export const fmtLong = (d) => `${HARI[d.getDay()]}, ${d.getDate()} ${BLN[d.getMonth()]} ${d.getFullYear()}`;
const fmtHM = (min) => `${Math.floor(min / 60)}:${pad(Math.round(min % 60))}`;
const fmtMin = (min) => (min >= 60 ? `${Math.floor(min / 60)} j ${Math.round(min % 60)} m` : `${Math.round(min)} m`);
const fmtPace = (p) => (p > 0 ? `${Math.floor(p)}:${pad(Math.round((p % 1) * 60) % 60)} /km` : '-');
const fmtKm = (km) => `${km.toFixed(2).replace('.', ',')} km`;
const dayStart = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const STATUS = () => ({ finished: ['Selesai', tc('#EEF4E2'), tc('#53703E')], cancelled: ['Dibatalkan', tc('#F2F1E6'), tc('#9B9D6B')], active: ['Aktif', tc('#E6EFF4'), tc('#5A85AC')], planned: ['Direncanakan', tc('#F7F4E8'), tc('#A3966D')] });

// ------------------------------------------------------------------ top bar
export function TopBar({ title = 'Histori Gunung' }) {
  return <BaseTopBar title={title} back />;
}

const Badge = ({ status }) => {
  const [lbl, bg, fg] = STATUS()[status] || STATUS().finished;
  return <View style={[s.badge, { backgroundColor: bg }]}><T s={8} lh={12} c={fg}>{lbl}</T></View>;
};

// ------------------------------------------------------------------ track gunung
// Jejak GPS digambar dengan SVG di atas latar topografi (gaya sama dengan Peta Jalur).
export function TrackView({ trip, height = 300 }) {
  const [w, setW] = useState(0);
  const pts = trip.trackPoints();
  const geo = useMemo(() => {
    if (pts.length < 2 || !w) return null;
    const PAD = 30;
    const k = Math.cos((pts[0].latitude * Math.PI) / 180);
    const xy = pts.map((p) => [p.longitude * k, -p.latitude]);
    const xs = xy.map((p) => p[0]);
    const ys = xy.map((p) => p[1]);
    const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const sc = Math.min((w - PAD * 2) / Math.max(maxX - minX, 1e-6), (height - PAD * 2) / Math.max(maxY - minY, 1e-6));
    const ox = (w - (maxX - minX) * sc) / 2;
    const oy = (height - (maxY - minY) * sc) / 2;
    return xy.map(([x, y]) => [ox + (x - minX) * sc, oy + (y - minY) * sc]);
  }, [trip.id, pts.length, w, height]);
  const maxAlt = trip.maxAltitudeM();
  const line = geo ? geo.map((p) => p.join(',')).join(' ') : '';
  const end = geo ? geo[geo.length - 1] : null;

  return (
    <View style={[s.track, { height }]} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && (
        <Svg width={w} height={height} style={StyleSheet.absoluteFill}>
          <Defs>
            <RadialGradient id="tv" cx="50%" cy="45%" r="60%">
              <Stop offset="0" stopColor={tc('#b6c59c')} />
              <Stop offset="1" stopColor={tc('#e8eddc')} />
            </RadialGradient>
          </Defs>
          <Rect width={w} height={height} fill="url(#tv)" />
          <SvgG fill="none" stroke={tc('#94a77e')} strokeWidth="1" opacity={0.3}>
            {Array.from({ length: 9 }, (_, i) => (
              <Path key={i} d={`M ${-40 + i * 12} ${height + 20} C ${w * 0.2} ${height * 0.55 - i * 9}, ${w * 0.55} ${height * 0.8 - i * 14}, ${w * 0.6} ${height * 0.3 - i * 6} S ${w * 0.85} ${-10 + i * 6}, ${w + 40} ${-30 + i * 14}`} />
            ))}
          </SvgG>
          {geo && (
            <>
              <Polyline points={line} stroke={tc('#fff')} strokeWidth="8" strokeLinejoin="round" strokeLinecap="round" fill="none" />
              <Polyline points={line} stroke={tc('#355f3c')} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round" fill="none" />
              <Circle cx={geo[0][0]} cy={geo[0][1]} r="9" fill={tc('#fff')} stroke={tc('#44673c')} strokeWidth="2" />
              <Circle cx={geo[0][0]} cy={geo[0][1]} r="3" fill={tc('#44673c')} />
              <Circle cx={end[0]} cy={end[1]} r="11" fill={tc('#355f3c')} stroke={tc('#fff')} strokeWidth="2" />
            </>
          )}
        </Svg>
      )}
      {geo && <View style={[s.endTag, { left: Math.min(w - 54, Math.max(4, end[0] - 25)), top: Math.max(4, end[1] - 34) }]}><T f="semi" s={8} c={tc('#344C2D')}>Akhir</T></View>}
      {!geo && w > 0 && (
        <View style={s.center}>
          <Icon name="route" size={28} color={tc('#8BA176')} />
          <T s={10} c={G.mute}>Track tidak tersedia untuk pendakian ini</T>
        </View>
      )}
      {geo && (
        <View style={s.legend}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 12, height: 3, borderRadius: 5, backgroundColor: tc('#355F3C') }} /><T s={7} c={tc('#8F9E80')}>Jejak GPS</T></View>
          {maxAlt != null && <T s={7} c={tc('#8F9E80')}>Tertinggi {maxAlt.toLocaleString('id-ID')} mdpl · naik {trip.elevationGainM().toLocaleString('id-ID')} m</T>}
        </View>
      )}
    </View>
  );
}

// ------------------------------------------------------------------ filter tanggal
const PRESETS = [['7', '7 hari terakhir', 7], ['30', '30 hari terakhir', 30], ['90', '90 hari terakhir', 90], ['all', 'Semua riwayat', null]];

function DateBox({ label, value, onChange }) {
  return (
    <View style={s.dateBox}>
      <T s={9} lh={13.5} c={tc('#829274')}>{label}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 }}>
        <TouchableOpacity onPress={() => onChange(addDays(value, -1))} hitSlop={8}><Icon name="back" size={14} color={G.fernDark} /></TouchableOpacity>
        <T f="medium" s={11} c={G.text2}>{fmtShort(value)}</T>
        <TouchableOpacity onPress={() => onChange(addDays(value, 1))} hitSlop={8}><Icon name="chevronRight" size={14} color={G.fernDark} /></TouchableOpacity>
      </View>
    </View>
  );
}

function DateSheet({ visible, value, onClose, onApply }) {
  const today = dayStart(new Date());
  const [from, setFrom] = useState(value.from || addDays(today, -30));
  const [to, setTo] = useState(value.to || today);
  const applyCustom = () => {
    if (from > to) { Alert.alert('Rentang tidak valid', 'Tanggal "Dari" harus sebelum atau sama dengan "Sampai".'); return; }
    onApply({ key: 'custom', label: `${fmtShort(from)} – ${fmtShort(to)}`, from, to });
  };
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.backdrop} onPress={onClose} />
      <View style={s.sheet}>
        <View style={s.handle} />
        <Eyebrow s={7} ls={1.1}>FILTER RIWAYAT</Eyebrow>
        <T f="serif" s={24} lh={34} c={G.text2} style={{ marginTop: 4, marginBottom: 6 }}>Pilih tanggal pendakian</T>
        {PRESETS.map(([k, label, n]) => (
          <TouchableOpacity key={k} style={s.opt} onPress={() => onApply({ key: k, label, from: n ? addDays(today, -(n - 1)) : null, to: n ? today : null })}>
            <T s={12} c={G.text2}>{label}</T>
            {value.key === k && <Icon name="check" size={16} color={G.fern} strokeWidth={2.2} />}
          </TouchableOpacity>
        ))}
        <T f="medium" s={11} c={G.fernDark} style={{ marginTop: 16 }}>Atur tanggal</T>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
          <DateBox label="Dari" value={from} onChange={setFrom} />
          <DateBox label="Sampai" value={to} onChange={setTo} />
        </View>
        <SolidButton label="Terapkan" onPress={applyCustom} style={{ marginTop: 16 }} />
      </View>
    </Modal>
  );
}

// ------------------------------------------------------------------ Riwayat (Histori Gunung)
export function History({ navigation }) {
  const { trips } = useApp();
  const [range, setRange] = useState({ key: 'all', label: 'Tanggal', from: null, to: null });
  const [sheet, setSheet] = useState(false);

  const list = trips
    .filter((t) => t.status === 'finished' || t.status === 'cancelled')
    .filter((t) => {
      if (!range.from) return true;
      const d = dayStart(t.startDate);
      return d >= range.from && d <= range.to;
    })
    .sort((a, b) => b.startDate - a.startDate);

  return (
    <Screen title="Histori Gunung" back>
      <Eyebrow s={6} ls={1.1}>JEJAK YANG SUDAH KAMU TEMPUH</Eyebrow>
      <T f="serif" s={31} lh={34.1} ls={-0.5} c={G.text2} style={{ marginTop: 9 }}>Histori Gunung<T f="serif" s={31} c={tc('#8BA56A')}>.</T></T>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14, gap: 8 }}>
        <TouchableOpacity style={s.pill} onPress={() => setSheet(true)}>
          <Icon name="calendar" size={13} color={tc('#7E9367')} />
          <T s={9} lh={13.5} c={tc('#7E9367')}>{range.key === 'all' ? 'Tanggal' : range.label}</T>
        </TouchableOpacity>
        {range.key !== 'all' && (
          <TouchableOpacity onPress={() => setRange({ key: 'all', label: 'Tanggal', from: null, to: null })} hitSlop={8}>
            <Icon name="close" size={16} color={G.mute} />
          </TouchableOpacity>
        )}
      </View>
      <View style={s.list}>
        {list.length === 0 && <T s={11} c={G.mute} style={{ padding: 16 }}>Tidak ada riwayat pendakian pada rentang ini.</T>}
        {list.map((t, i) => (
          <TouchableOpacity key={t.id} style={[s.item, i === list.length - 1 && { borderBottomWidth: 0 }]} activeOpacity={0.7} onPress={() => navigation.navigate('HistoryDetail', { tripId: t.id })}>
            <View style={s.itemIcon}><Icon name="mountain" size={20} color={tc('#78946B')} /></View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <T f="bold" s={13} c={G.text2}>{t.mountain.name}</T>
                <T s={8} c={tc('#A0AD90')}>{fmtLong(t.startDate)}</T>
              </View>
              <T s={10} lh={15} c={tc('#94A086')} style={{ marginTop: 4 }}>
                {t.trailName} · {t.status === 'finished' ? `${fmtKm(t.distanceKm())} · ${fmtMin(t.durationMinutes())}` : 'tidak jadi berangkat'}
              </T>
              <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
                <Badge status={t.status} />
                {t.isSample && <View style={[s.badge, { backgroundColor: tc('#F2F4EE') }]}><T s={8} lh={12} c={tc('#A0AD90')}>contoh</T></View>}
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </View>
      {sheet && <DateSheet visible value={range} onClose={() => setSheet(false)} onApply={(r) => { setRange(r); setSheet(false); }} />}
    </Screen>
  );
}

// ------------------------------------------------------------------ Detail riwayat
export function HistoryDetail({ route }) {
  const { trips, user } = useApp();
  const trip = trips.find((t) => String(t.id) === String(route.params.tripId));
  if (!trip) return <Screen title="Histori Gunung" back><T s={11} c={G.mute}>Riwayat tidak ditemukan.</T></Screen>;

  return (
    <Screen title="Detail Pendakian" back contentStyle={{ paddingHorizontal: 16, paddingTop: 25 }}>
      <Eyebrow s={6} ls={1.1}>{fmtLong(trip.startDate).toUpperCase()}</Eyebrow>
      <T f="serif" s={31} lh={34.1} ls={-0.5} c={G.text2} style={{ marginTop: 9 }}>{trip.mountain.name}<T f="serif" s={31} c={tc('#8BA56A')}>.</T></T>
      <T s={10} lh={18} c={tc('#8C9980')} style={{ marginTop: 8 }}>{trip.trailName} · {trip.mountain.elevationMdpl.toLocaleString('id-ID')} mdpl</T>
      <View style={{ marginTop: 16 }}><TrackView trip={trip} /></View>
      <View style={s.panel}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={s.avatar}><T f="semi" s={14} c={G.avatarText}>{initials(user ? user.name : 'P')}</T></View>
          <View style={{ flex: 1 }}>
            <T f="serif" s={20} lh={26} c={G.text2}>{user ? user.name : 'Pendaki'}</T>
            <T s={10} lh={15} c={tc('#8A9A79')}>{fmtShort(trip.startDate)} · {trip.groupSize} orang</T>
          </View>
          <Badge status={trip.status} />
        </View>
      </View>
      <Metrics items={[
        { label: 'JARAK', value: fmtKm(trip.distanceKm()).replace(' km', ''), unit: 'km', note: `${trip.trackPoints().length} titik GPS` },
        { label: 'PACE RATA-RATA', value: fmtPace(trip.paceMinPerKm()).replace(' /km', ''), unit: '/km', note: 'Saat bergerak' },
        { label: 'WAKTU BERGERAK', value: fmtHM(trip.movingMinutes()), unit: 'jam', note: 'Kecepatan ≥ 0,5 km/h' },
        { label: 'WAKTU BERHENTI', value: fmtMin(trip.stoppedMinutes()), big: 22, note: 'Istirahat & berhenti' },
      ]} />
    </Screen>
  );
}

// ------------------------------------------------------------------ Profile
export function Profile({ navigation }) {
  const { user, trips, activeTrip, plannedTrip, updateProfile, logout } = useApp();
  const { mode: themeMode, setMode: setThemeMode } = useTheme();
  const [edit, setEdit] = useState(false);
  const [name, setName] = useState(user ? user.displayName : '');
  const [email, setEmail] = useState(user ? user.email : '');
  const [saving, setSaving] = useState(false);
  if (!user) return <Screen title="Profil" back><T s={11} c={G.mute}>Kamu belum masuk.</T></Screen>;

  const done = trips.filter((t) => t.status === 'finished');
  const totalKm = done.reduce((a, t) => a + t.distanceKm(), 0);
  const totalMin = done.reduce((a, t) => a + t.durationMinutes(), 0);
  const peaks = new Set(done.map((t) => t.mountain.id)).size;
  const contact = user.primaryContact();
  const current = activeTrip || plannedTrip;

  const save = async () => {
    setSaving(true);
    try { await updateProfile({ displayName: name, email }); setEdit(false); } catch (e) { Alert.alert('Belum bisa disimpan', e.message); } finally { setSaving(false); }
  };
  // Pindah ke Login dulu, baru hapus sesi (supaya layar Profil tidak dirender tanpa user).
  const out = () => Alert.alert('Keluar dari akun?', '', [
    { text: 'Batal', style: 'cancel' },
    { text: 'Keluar', style: 'destructive', onPress: () => { navigation.reset({ index: 0, routes: [{ name: 'Login' }] }); setTimeout(() => logout(), 0); } },
  ]);
  const menu = [
    ['history', 'Histori Gunung', 'History'],
    ['phone', 'Kontak Darurat', 'Contacts'],
    ['help', 'Pusat Bantuan', 'Guide'],
    ['pulse', 'Status Sistem', 'SystemStatus'],
    ...(user.isAdmin ? [['flask', 'Status Pengujian (admin)', 'TestStatus'], ['cloud', 'Pembaruan Data (admin)', 'DataUpdate']] : []),
  ];

  return (
    <Screen title="Profil" back>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <View style={s.bigAvatar}><T f="semi" s={18} c={G.avatarText}>{initials(user.name)}</T></View>
        <TouchableOpacity onPress={() => { setName(user.displayName); setEmail(user.email); setEdit(!edit); }} style={s.editBtn} accessibilityLabel="Ubah profil">
          <Icon name={edit ? 'close' : 'edit'} size={16} color={tc('#82917B')} />
        </TouchableOpacity>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 }}>
        <T f="serif" s={30} lh={45} c={G.text2}>{user.name}</T>
        {user.isAdmin && <View style={[s.badge, { backgroundColor: tc('#EEF4E2') }]}><T s={8} lh={12} c={tc('#53703E')}>Admin</T></View>}
      </View>
      <T s={12} lh={21.6} c={tc('#8D9987')}>Pendaki Alam · @{user.username || '-'}</T>
      <T s={12} lh={21.6} c={tc('#8D9987')}>{user.email || 'Email belum diisi'}</T>

      {edit && (
        <View style={[s.card, { padding: 16 }]}>
          <T s={9} lh={13.5} c={tc('#829274')}>Nama tampilan</T>
          <TextInput value={name} onChangeText={setName} placeholder={user.username} placeholderTextColor={tc('#B3BCA8')} style={s.input} />
          <T s={9} lh={13.5} c={tc('#829274')} style={{ marginTop: 12 }}>Email</T>
          <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" style={s.input} />
          <SolidButton label={saving ? 'Menyimpan...' : 'Simpan Profil'} onPress={saving ? undefined : save} style={{ marginTop: 14 }} />
        </View>
      )}

      <View style={s.notice}>
        <Icon name="mountain" size={20} color={G.text2} />
        <View style={{ flex: 1 }}>
          <T f="bold" s={13} c={G.text2}>{activeTrip ? 'Pendakian aktif' : plannedTrip ? 'Pendakian direncanakan' : 'Belum ada pendakian'}</T>
          <T s={12} lh={21.6} c={tc('#7D8C73')} style={{ marginTop: 7 }}>{current ? `Gunung ${current.trailName}` : 'Buat rencana dari Direktori Gunung.'}</T>
        </View>
      </View>

      <Metrics items={[
        { label: 'PENDAKIAN SELESAI', value: String(done.length), unit: 'kali', note: 'Tercatat di riwayat' },
        { label: 'TOTAL JARAK', value: fmtKm(totalKm).replace(' km', ''), unit: 'km', note: 'Dari jejak GPS' },
        { label: 'TOTAL WAKTU', value: fmtMin(totalMin), big: 22, note: 'Mulai hingga selesai' },
        { label: 'GUNUNG DIDAKI', value: String(peaks), unit: 'gunung', note: 'Puncak berbeda' },
      ]} />

      <View style={s.card}>
        <T s={7} lh={10.5} ls={1} c={tc('#8D9D7A')}>KONTAK DARURAT UTAMA</T>
        <T f="medium" s={12} lh={18} c={G.text2} style={{ marginTop: 6 }}>{contact ? `${contact.name} · ${contact.phone}` : 'Belum ada kontak darurat'}</T>
      </View>

      <View style={s.card}>
        <T s={7} lh={10.5} ls={1} c={tc('#8D9D7A')}>TAMPILAN</T>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
          {[['system', 'Ikuti sistem', 'phoneDevice'], ['light', 'Terang', 'sun'], ['dark', 'Gelap', 'moon']].map(([k, label, ic]) => {
            const on = themeMode === k;
            return (
              <TouchableOpacity key={k} onPress={() => setThemeMode(k)} accessibilityState={{ selected: on }}
                style={[s.themeOpt, on && { backgroundColor: G.primary, borderColor: G.primary }]}>
                <Icon name={ic} size={16} color={on ? tc('#FFFFFF') : G.text2} />
                <T s={10} c={on ? tc('#FFFFFF') : G.text2}>{label}</T>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={[s.card, { paddingVertical: 4 }]}>
        {menu.map(([ic, t, to], i) => (
          <TouchableOpacity key={to} style={[s.menu, i === menu.length - 1 && { borderBottomWidth: 0 }]} onPress={() => navigation.navigate(to)}>
            <View style={s.menuIcon}><Icon name={ic} size={17} color={tc('#7C965C')} /></View>
            <T s={12} c={G.text2} style={{ flex: 1 }}>{t}</T>
            <Icon name="chevronRight" size={16} color={tc('#A0AD90')} />
          </TouchableOpacity>
        ))}
      </View>

      <OutlineButton icon="logout" label="Keluar" onPress={out} color={G.clay} border={G.clayBorder} bg="transparent" style={{ marginTop: 18 }} />
    </Screen>
  );
}

const s = themed(() => ({
  themeOpt: { flex: 1, alignItems: 'center', gap: 5, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: G.border },
  badge: { borderRadius: 4, paddingHorizontal: 7, paddingVertical: 3, alignSelf: 'flex-start' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: tc('#EEF3E5'), borderWidth: 1, borderColor: tc('#DCE5CE'), borderRadius: 20, paddingVertical: 10, paddingHorizontal: 12 },
  list: { marginTop: 16, backgroundColor: G.surface, borderWidth: 1, borderColor: G.border, borderRadius: 12, paddingHorizontal: 14 },
  item: { flexDirection: 'row', gap: 12, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: tc('#E6ECDE') },
  itemIcon: { width: 36, height: 36, borderRadius: 9, backgroundColor: G.sageSoft, alignItems: 'center', justifyContent: 'center' },
  backdrop: { flex: 1, backgroundColor: tc('rgba(16,38,30,0.35)') },
  sheet: { backgroundColor: tc('#FCFDF9'), paddingHorizontal: 20, paddingBottom: 34, paddingTop: 10, borderTopLeftRadius: 17, borderTopRightRadius: 17 },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: tc('#D5DFC6'), alignSelf: 'center', marginBottom: 14 },
  opt: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: tc('#EDF1E5') },
  dateBox: { flex: 1, backgroundColor: tc('#F8FAF4'), borderWidth: 1, borderColor: tc('#DEE5D3'), borderRadius: 6, padding: 10 },
  track: { borderRadius: 12, overflow: 'hidden', backgroundColor: tc('#E3EAD6'), borderWidth: 1, borderColor: tc('#D9E2CD') },
  center: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 8 },
  endTag: { position: 'absolute', backgroundColor: tc('#fff'), borderRadius: 5, paddingHorizontal: 8, paddingVertical: 4 },
  legend: { position: 'absolute', left: 12, bottom: 12, gap: 3, backgroundColor: tc('rgba(255,255,255,0.94)'), borderWidth: 1, borderColor: tc('#E1E7D9'), borderRadius: 6, padding: 8 },
  panel: { marginTop: 16, backgroundColor: G.sage, borderWidth: 1, borderColor: tc('#E0E7D4'), borderRadius: 12, padding: 16 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: G.mint, borderWidth: 3, borderColor: tc('rgba(255,255,255,0.6)'), alignItems: 'center', justifyContent: 'center' },
  bigAvatar: { width: 55, height: 55, borderRadius: 28, marginTop: 10, backgroundColor: G.mint, borderWidth: 3, borderColor: tc('rgba(255,255,255,0.19)'), alignItems: 'center', justifyContent: 'center' },
  editBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: tc('#fff'), borderWidth: 1, borderColor: tc('#DEE5D5'), alignItems: 'center', justifyContent: 'center' },
  input: { height: 45.5, backgroundColor: tc('#F8FAF4'), borderWidth: 1, borderColor: tc('#DEE5D3'), borderRadius: 6, paddingHorizontal: 12, marginTop: 7, fontFamily: F.regular, fontSize: 13, color: G.text },
  notice: { flexDirection: 'row', gap: 15, backgroundColor: tc('#EFF4E9'), borderRadius: 9, padding: 18, marginTop: 20 },
  card: { backgroundColor: G.surface, borderWidth: 1, borderColor: G.border, borderRadius: 12, padding: 14, marginTop: 12 },
  menu: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: tc('#EDF1E5') },
  menuIcon: { width: 30, height: 30, borderRadius: 8, backgroundColor: G.sageSoft, alignItems: 'center', justifyContent: 'center' },
}));