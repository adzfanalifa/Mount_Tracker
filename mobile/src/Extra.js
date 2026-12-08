import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet, Alert, Linking, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, G, F, tc, themed } from './theme';
import { useApp } from './store';
import { dateUtil } from './models';
import { diagnoseLocation, checkNetwork, requestPermission } from './location';

// ------------------------------------------------------------ komponen kecil
export const Screen = ({ children }) => (
  <ScrollView style={{ backgroundColor: G.bg }} contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 20, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
    {children}
  </ScrollView>
);
export const Card = ({ children, style }) => <View style={[x.card, style]}>{children}</View>;
// Tombol: warna abu-abu lama (#555) ditampilkan sebagai tombol garis ala desain.
export const Btn = ({ t, onPress, color = G.primary, style, disabled }) => {
  const outline = color === tc('#555');
  const bg = outline ? tc('rgba(246,248,239,0.5)') : color === C.accent ? G.primary : color;
  return (
    <TouchableOpacity disabled={disabled} onPress={onPress} style={[x.btn, outline ? x.btnOutline : { backgroundColor: bg }, { opacity: disabled ? 0.5 : 1 }, style]}>
      <Text style={[x.btnT, outline && { color: G.fernDark }]}>{t}</Text>
    </TouchableOpacity>
  );
};
export const Field = ({ label, style, ...props }) => (
  <View style={{ marginTop: 14 }}>
    <Text style={x.label}>{label}</Text>
    <TextInput placeholderTextColor={tc('#B3BCA8')} style={[x.input, style]} autoCapitalize="none" {...props} />
  </View>
);
export const Chip = ({ t, on, onPress }) => (
  <TouchableOpacity onPress={onPress} style={[x.chip, on && x.chipOn]}>
    <Text style={[x.chipT, on && { color: tc('#53703E'), fontFamily: F.medium }]}>{t}</Text>
  </TouchableOpacity>
);
const Stepper = ({ label, value, setValue, min = 1, max = 99 }) => (
  <View style={[x.line, { marginTop: 12 }]}>
    <Text style={x.b}>{label}</Text>
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <TouchableOpacity onPress={() => setValue(Math.max(min, value - 1))}><Ionicons name="remove-circle-outline" size={28} color={G.fern} /></TouchableOpacity>
      <Text style={[x.b, { marginHorizontal: 14, minWidth: 20, textAlign: 'center' }]}>{value}</Text>
      <TouchableOpacity onPress={() => setValue(Math.min(max, value + 1))}><Ionicons name="add-circle-outline" size={28} color={G.fern} /></TouchableOpacity>
    </View>
  </View>
);

export const pad = (n) => String(n).padStart(2, '0');
export const fmtDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fmtDateTime = (d) => `${fmtDate(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
function parseDate(s) {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(s).trim());
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? d : null;
}
const call = (phone) => Linking.openURL(`tel:${phone}`).catch(() => Alert.alert('Tidak bisa menelepon', `Hubungi manual: ${phone}`));

// ------------------------------------------------------------- Rencana Pendakian
export function PlanHike({ navigation, route }) {
  const { addTrip, user, mountains } = useApp();
  const [mId, setMId] = useState(String((route.params && route.params.mountainId) || mountains[0].id));
  const mountain = mountains.find((m) => String(m.id) === mId) || mountains[0];
  const [saving, setSaving] = useState(false);
  const [trail, setTrail] = useState(mountain.trails[0]);
  const trailName = mountain.trails.includes(trail) ? trail : mountain.trails[0];
  const [date, setDate] = useState(fmtDate(dateUtil.addDays(new Date(), 1)));
  const [people, setPeople] = useState(2);
  const [days, setDays] = useState(2);
  const [ret, setRet] = useState('16:00');
  const [notes, setNotes] = useState('');
  const contact = user ? user.primaryContact() : null;

  const pick = (m) => { setMId(String(m.id)); setTrail(m.trails[0]); };

  const submit = async () => {
    if (!contact) {
      Alert.alert('Kontak darurat belum ada', 'Tambahkan minimal satu kontak darurat sebelum membuat rencana pendakian.', [
        { text: 'Batal', style: 'cancel' },
        { text: 'Tambah Kontak', onPress: () => navigation.navigate('Contacts') },
      ]);
      return;
    }
    const start = parseDate(date);
    if (!start) return Alert.alert('Tanggal tidak valid', 'Gunakan format TAHUN-BULAN-TANGGAL, contoh 2026-12-24.');
    const t = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(ret.trim());
    if (!t) return Alert.alert('Jam tidak valid', 'Gunakan format JJ:MM, contoh 16:00.');
    setSaving(true);
    try {
      const end = dateUtil.addDays(start, days - 1);
      end.setHours(+t[1], +t[2], 0, 0);
      await addTrip({ mountain, trailName, groupSize: people, plannedDays: days, startDate: start, expectedReturnAt: end, notes });
      Alert.alert('Rencana tersimpan', 'Status: Direncanakan. Tekan Mulai Pendakian di Ringkasan saat berangkat.', [{ text: 'OK', onPress: () => navigation.navigate('Main') }]);
    } catch (e) {
      Alert.alert('Rencana belum tersimpan', e.message);
    } finally {
      setSaving(false);
    }
    return undefined;
  };

  return (
    <Screen>
      <Text style={x.eyebrow}>RENCANAKAN LANGKAH</Text>
      <Text style={x.title}>Rencana pendakian<Text style={{ color: tc('#8BA56A') }}>.</Text></Text>
      <Text style={[x.h2, { marginTop: 18 }]}>Gunung</Text>
      <View style={x.wrap}>{mountains.map((m) => <Chip key={m.id} t={m.name} on={String(m.id) === String(mountain.id)} onPress={() => pick(m)} />)}</View>
      <Text style={[x.h2, { marginTop: 14 }]}>Jalur</Text>
      <View style={x.wrap}>{mountain.trails.map((tr) => <Chip key={tr} t={tr} on={tr === trailName} onPress={() => setTrail(tr)} />)}</View>

      <Field label="Tanggal berangkat (TAHUN-BULAN-TANGGAL)" value={date} onChangeText={setDate} keyboardType="numbers-and-punctuation" />
      <Stepper label="Jumlah orang" value={people} setValue={setPeople} />
      <Stepper label="Lama pendakian (hari)" value={days} setValue={setDays} max={14} />
      <Field label="Perkiraan jam turun di hari terakhir (JJ:MM)" value={ret} onChangeText={setRet} keyboardType="numbers-and-punctuation" />
      <Field label="Catatan (opsional)" value={notes} onChangeText={setNotes} multiline style={{ height: 80, textAlignVertical: 'top' }} />

      <Card style={{ marginTop: 16 }}>
        <Text style={x.mute}>Kontak darurat utama</Text>
        {contact ? <Text style={x.b}>{contact.name} · {contact.phone}</Text> : <Text style={[x.body, { color: C.warn }]}>Belum ada kontak darurat</Text>}
        <TouchableOpacity onPress={() => navigation.navigate('Contacts')}><Text style={[x.body, { color: G.fernDark, marginTop: 6, textDecorationLine: 'underline' }]}>Kelola kontak darurat</Text></TouchableOpacity>
      </Card>
      <Btn t={saving ? 'Menyimpan...' : 'Simpan Rencana'} onPress={submit} disabled={saving} style={{ marginTop: 16 }} />
    </Screen>
  );
}

// -------------------------------------------------------------- Kontak Darurat
export function Contacts() {
  const { user, addContact, removeContact, setPrimaryContact } = useApp();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [rel, setRel] = useState('');
  const [busy, setBusy] = useState(false);
  const contacts = user ? user.emergencyContacts : [];

  const run = async (fn, title) => {
    setBusy(true);
    try { await fn(); return true; } catch (e) { Alert.alert(title, e.message); return false; } finally { setBusy(false); }
  };
  const add = async () => {
    const ok = await run(() => addContact({ name, phone, relationship: rel }), 'Kontak belum tersimpan');
    if (ok) { setName(''); setPhone(''); setRel(''); }
  };
  const del = (c) => Alert.alert('Hapus kontak?', c.name, [
    { text: 'Batal', style: 'cancel' },
    { text: 'Hapus', style: 'destructive', onPress: () => run(() => removeContact(c.id), 'Gagal menghapus') },
  ]);

  return (
    <Screen>
      {contacts.length === 0 && <Text style={x.mute}>Belum ada kontak. Tambahkan minimal satu sebelum mendaki.</Text>}
      {contacts.map((c) => (
        <Card key={c.id} style={x.contact}>
          <TouchableOpacity onPress={() => run(() => setPrimaryContact(c.id), 'Gagal mengganti kontak utama')}>
            <Ionicons name={c.isPrimary ? 'star' : 'star-outline'} size={22} color={c.isPrimary ? C.warn : C.mute} />
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={x.b}>{c.name}{c.isPrimary ? ' (utama)' : ''}</Text>
            <Text style={x.mute}>{c.phone}{c.relationship ? ` · ${c.relationship}` : ''}</Text>
          </View>
          <TouchableOpacity onPress={() => call(c.phone)} style={{ marginRight: 14 }}><Ionicons name="call" size={22} color={G.fern} /></TouchableOpacity>
          <TouchableOpacity onPress={() => del(c)}><Ionicons name="trash" size={22} color={C.red} /></TouchableOpacity>
        </Card>
      ))}
      <Text style={[x.h2, { marginTop: 20 }]}>Tambah kontak</Text>
      <Field label="Nama" value={name} onChangeText={setName} autoCapitalize="words" />
      <Field label="Nomor telepon" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <Field label="Hubungan (opsional)" value={rel} onChangeText={setRel} autoCapitalize="words" />
      <Btn t={busy ? 'Menyimpan...' : 'Simpan Kontak'} onPress={add} disabled={busy} style={{ marginTop: 16 }} />
    </Screen>
  );
}

// ---------------------------------------------------------------- Darurat (SOS)
const TYPES = [['sos', 'Darurat umum'], ['lost', 'Tersesat'], ['injury', 'Cedera'], ['weather', 'Cuaca buruk']];
const TYPE_LABEL = Object.fromEntries(TYPES);

export function Emergency({ navigation }) {
  const { triggerSOS, resolveEmergency, user } = useApp();
  const [phase, setPhase] = useState('countdown'); // countdown | sending | sent
  const [sec, setSec] = useState(5);
  const [type, setType] = useState('sos');
  const [message, setMessage] = useState('');
  const [event, setEvent] = useState(null);
  const contact = user ? user.primaryContact() : null;

  const send = async () => {
    setPhase('sending');
    const ev = await triggerSOS({ type, message });
    setEvent(ev);
    setPhase('sent');
  };

  useEffect(() => {
    if (phase !== 'countdown') return undefined;
    if (sec <= 0) { send(); return undefined; }
    const h = setTimeout(() => setSec((s) => s - 1), 1000);
    return () => clearTimeout(h);
  }, [phase, sec]);

  if (phase !== 'sent') {
    return (
      <Screen>
        <View style={{ alignItems: 'center', marginTop: 20 }}>
          <View style={x.sosRing}><View style={x.sosCircle}>{phase === 'sending' ? <ActivityIndicator color={tc('#fff')} size="large" /> : <Text style={x.sosNum}>{sec}</Text>}</View></View>
          <Text style={[x.h2, { marginTop: 14 }]}>{phase === 'sending' ? 'Mencatat lokasi dan SOS...' : 'SOS dicatat dalam beberapa detik'}</Text>
          <Text style={x.mute}>Tekan Batal jika tertekan tidak sengaja.</Text>
        </View>
        <View style={[x.wrap, { marginTop: 20 }]}>{TYPES.map(([k, l]) => <Chip key={k} t={l} on={k === type} onPress={() => setType(k)} />)}</View>
        <Field label="Pesan (opsional)" value={message} onChangeText={setMessage} multiline style={{ height: 70, textAlignVertical: 'top' }} />
        <Btn t="Batal" color={tc('#555')} onPress={() => navigation.goBack()} disabled={phase === 'sending'} style={{ marginTop: 16 }} />
        <Btn t="Kirim sekarang" color={G.danger} onPress={send} disabled={phase === 'sending'} style={{ marginTop: 10 }} />
      </Screen>
    );
  }

  const loc = event.location;
  return (
    <Screen>
      <Card style={{ borderColor: tc('#E3C4B8'), backgroundColor: tc('#FBF4F1') }}>
        <Text style={[x.h2, { color: C.red }]}>SOS tercatat · {TYPE_LABEL[event.type]}</Text>
        <Text style={x.mute}>{fmtDateTime(event.triggeredAt)}</Text>
        <Text style={[x.b, { marginTop: 8 }]}>Lokasi: {loc.toString()}</Text>
        {!loc.isAvailable() && <Text style={[x.body, { color: C.warn, marginTop: 4 }]}>Posisi tidak diketahui. Sebutkan perkiraan lokasimu saat menghubungi.</Text>}
        {event.message ? <Text style={[x.mute, { marginTop: 6 }]}>Pesan: {event.message}</Text> : null}
      </Card>

      <Card>
        <Text style={[x.body, { color: event.sent ? G.fernDark : G.clay }]}>
          {event.sent
            ? 'SOS sudah terkirim ke server dan tercatat untuk tim. Tetap hubungi kontak darurat lewat tombol di bawah.'
            : `SOS belum terkirim ke server${event.sendError ? ` (${event.sendError})` : ''}. Hubungi langsung lewat tombol di bawah.`}
        </Text>
      </Card>

      {contact ? <Btn t={`Telepon ${contact.name}`} color={G.fern} onPress={() => call(contact.phone)} style={{ marginTop: 12 }} />
        : <Text style={[x.mute, { marginTop: 12 }]}>Belum ada kontak darurat.</Text>}
      <Btn t="Telepon Basarnas 115" color={G.danger} onPress={() => call('115')} style={{ marginTop: 10 }} />
      <Btn t="Situasi sudah aman" color={tc('#555')} style={{ marginTop: 10 }} onPress={() => { resolveEmergency(event, 'resolved'); navigation.goBack(); }} />
    </Screen>
  );
}

// ---------------------------------------------------------------- Status Sistem
const CATS = ['Login', 'Lokasi', 'Peta', 'Data gunung', 'Lainnya'];

export function SystemStatus() {
  const { user, activeTrip, issues, addIssue } = useApp();
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [cat, setCat] = useState(CATS[1]);
  const [desc, setDesc] = useState('');

  const run = async () => {
    setBusy(true);
    const [d, net] = await Promise.all([diagnoseLocation(), checkNetwork()]);
    setRes({ ...d, net });
    setBusy(false);
  };
  useEffect(() => { run(); }, []);

  const grant = async () => { await requestPermission(); run(); };
  const save = async () => {
    try { await addIssue({ category: cat, description: desc }); setDesc(''); Alert.alert('Terkirim', 'Laporan kendala tersimpan.'); } catch (e) { Alert.alert('Belum bisa disimpan', e.message); }
  };

  const rows = res ? [
    ['Izin lokasi', res.permission === 'granted', res.permission === 'granted' ? 'Diizinkan' : 'Belum diizinkan'],
    ['GPS perangkat', res.servicesEnabled, res.servicesEnabled ? 'Aktif' : 'Mati'],
    ['Posisi saat ini', res.position.isAvailable(), res.position.toString()],
    ['Jaringan internet', res.net, res.net ? 'Terhubung' : 'Tidak ada koneksi'],
    ['Kontak darurat', !!(user && user.hasEmergencyContact()), user && user.hasEmergencyContact() ? `${user.emergencyContacts.length} kontak` : 'Belum ada'],
  ] : [];

  return (
    <Screen>
      <Text style={x.mute}>Cek kesiapan perangkat sebelum dan selama mendaki.</Text>
      {busy && !res && <ActivityIndicator color={C.accent} style={{ marginTop: 20 }} />}
      {rows.map(([label, ok, detail]) => (
        <Card key={label} style={x.contact}>
          <Ionicons name={ok ? 'checkmark-circle' : 'alert-circle'} size={24} color={ok ? C.ok : C.warn} />
          <View style={{ marginLeft: 12, flex: 1 }}><Text style={x.b}>{label}</Text><Text style={x.mute}>{detail}</Text></View>
        </Card>
      ))}
      {res && res.permission !== 'granted' && <Btn t="Izinkan Akses Lokasi" onPress={grant} style={{ marginTop: 10 }} />}
      <Btn t={busy ? 'Memeriksa...' : 'Jalankan Ulang Cek'} onPress={run} disabled={busy} color={tc('#555')} style={{ marginTop: 10 }} />
      {activeTrip && (
        <Card style={{ marginTop: 14 }}>
          <Text style={x.b}>Pendakian aktif: {activeTrip.trailName}</Text>
          <Text style={x.mute}>{activeTrip.locations.length} titik tercatat, {activeTrip.unavailableCount()} tidak tersedia</Text>
        </Card>
      )}

      <Text style={[x.h2, { marginTop: 24 }]}>Laporkan kendala</Text>
      <View style={[x.wrap, { marginTop: 8 }]}>{CATS.map((c) => <Chip key={c} t={c} on={c === cat} onPress={() => setCat(c)} />)}</View>
      <Field label="Deskripsi" value={desc} onChangeText={setDesc} multiline style={{ height: 80, textAlignVertical: 'top' }} />
      <Btn t="Simpan Laporan" onPress={save} style={{ marginTop: 12 }} />
      {issues.map((i) => (
        <Card key={i.id}>
          <Text style={x.b}>{i.category} · {i.status}</Text>
          <Text style={x.mute}>{fmtDateTime(i.createdAt)}</Text>
          <Text style={[x.body, { marginTop: 4 }]}>{i.description}</Text>
        </Card>
      ))}
    </Screen>
  );
}

export const x = themed(() => ({
  card: { backgroundColor: G.surface, borderWidth: 1, borderColor: G.border, borderRadius: 12, padding: 14, marginTop: 12 },
  btn: { borderRadius: 7, height: 45.5, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  btnOutline: { borderWidth: 1, borderColor: tc('#C7D5B6'), backgroundColor: tc('rgba(246,248,239,0.5)'), height: 42.5 },
  btnT: { color: tc('#fff'), fontFamily: F.medium, fontSize: 13 },
  label: { color: tc('#829274'), fontFamily: F.regular, fontSize: 10, marginBottom: 7 },
  input: { backgroundColor: tc('#F8FAF4'), borderWidth: 1, borderColor: tc('#DEE5D3'), color: G.text, borderRadius: 6, paddingHorizontal: 12, paddingVertical: 11, fontFamily: F.regular, fontSize: 13 },
  chip: { borderWidth: 1, borderColor: tc('#E0E7D5'), backgroundColor: tc('#fff'), paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6, marginRight: 8, marginBottom: 8 },
  chipOn: { backgroundColor: tc('#EEF4E2'), borderColor: tc('#D3DFC2') },
  chipT: { color: tc('#7D8A70'), fontFamily: F.regular, fontSize: 11 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  contact: { flexDirection: 'row', alignItems: 'center' },
  eyebrow: { color: G.eyebrow, fontFamily: F.semi, fontSize: 8, letterSpacing: 1.4 },
  title: { color: G.text2, fontFamily: F.serif, fontSize: 31, lineHeight: 36, marginTop: 8 },
  h2: { color: G.text, fontFamily: F.serif, fontSize: 21, lineHeight: 28 },
  b: { color: G.text2, fontFamily: F.medium, fontSize: 13 },
  body: { color: G.text2, fontFamily: F.regular, fontSize: 12, lineHeight: 18 },
  mute: { color: G.mute, fontFamily: F.regular, fontSize: 11, lineHeight: 16 },
  sosRing: { width: 150, height: 150, borderRadius: 75, backgroundColor: tc('#F3E5DF'), alignItems: 'center', justifyContent: 'center' },
  sosCircle: { width: 116, height: 116, borderRadius: 58, backgroundColor: G.danger, alignItems: 'center', justifyContent: 'center' },
  sosNum: { color: tc('#fff'), fontSize: 52, fontFamily: F.semi },
}));