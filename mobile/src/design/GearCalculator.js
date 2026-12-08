import React, { useState } from 'react';
import { View, ScrollView, TouchableOpacity, TextInput, StyleSheet, Share, Alert } from 'react-native';
import { G, F, tc, themed } from '../theme';
import { T, Icon, PlannerTitle } from '../ui';
import { Metrics } from './RouteExplorer';
import { calculateGear, decimal, gearItems, rupiah } from './expedition';

// Porting GearCalculator (Kalkulator Starterpack) dari desain.

const CATS = ['Semua', 'Bermalam', 'Memasak', 'Pribadi', 'Keselamatan', 'Logistik'];
const COL = [70, 300, 100, 110, 100, 120, 120];

function Setting({ label, value, unit, onChange }) {
  return (
    <View style={{ width: '47%', flexGrow: 1, gap: 9 }}>
      <T s={9} lh={13.5} c={tc('#829274')}>{label}</T>
      <View style={g.setting}>
        <TextInput value={String(value)} onChangeText={onChange} keyboardType="number-pad" style={g.settingInput} />
        <T s={10} lh={15} c={tc('#A0AC90')} style={{ paddingRight: 13, paddingLeft: 7 }}>{unit}</T>
      </View>
    </View>
  );
}

function Check({ on, disabled, onPress }) {
  return (
    <TouchableOpacity disabled={disabled} onPress={onPress} hitSlop={8} style={[g.check, on && { backgroundColor: tc('#5F7C47'), borderColor: tc('#5F7C47') }, disabled && { opacity: 0.35 }]}>
      {on ? <Icon name="check" size={10} color={tc('#fff')} strokeWidth={2.6} /> : null}
    </TouchableOpacity>
  );
}

export function GearCalculator() {
  const [trip, setTrip] = useState({ people: 4, days: 3, nights: 2, rainy: false });
  const [overrides, setOverrides] = useState({});
  const [ready, setReady] = useState([]);
  const [category, setCategory] = useState('Semua');
  const [search, setSearch] = useState('');
  const [onlyMissing, setOnlyMissing] = useState(false);
  const rows = calculateGear(trip, overrides);
  const totalWeight = rows.reduce((sum, i) => sum + i.totalWeight, 0);
  const totalPrice = rows.reduce((sum, i) => sum + i.totalPrice, 0);
  const needed = rows.filter((i) => i.quantity > 0);
  const prepared = needed.filter((i) => ready.includes(i.id));
  const missingEssential = needed.filter((i) => i.essential && !ready.includes(i.id)).length;
  const visible = rows.filter((i) => (category === 'Semua' || i.category === category)
    && i.name.toLowerCase().includes(search.toLowerCase())
    && (!onlyMissing || (!ready.includes(i.id) && i.quantity > 0)));

  function update(id, field, value) {
    const n = Math.max(0, Math.min(field === 'price' ? 100000000 : field === 'weight' ? 100 : 10000, Number(String(value).replace(',', '.')) || 0));
    setOverrides((p) => ({ ...p, [id]: { ...p[id], [field]: field === 'quantity' ? Math.floor(n) : n } }));
  }
  function changeTrip(field, value) {
    const n = Math.max(field === 'nights' ? 0 : 1, Math.min(field === 'people' ? 30 : field === 'days' ? 14 : 13, Math.floor(Number(value) || 0)));
    setTrip((p) => { const next = { ...p, [field]: n }; next.nights = Math.min(next.nights, next.days - 1); return next; });
  }
  async function exportCsv() {
    const lines = [
      ['Rencana Rinjani via Sembalun', `${trip.people} pendaki`, `${trip.days} hari`, `${trip.nights} malam`],
      ['Perlengkapan', 'Kategori', 'Jumlah', 'Satuan', 'Berat per unit (kg)', 'Total berat (kg)', 'Biaya per unit (Rp)', 'Subtotal (Rp)', 'Status'],
      ...needed.map((r) => [r.name, r.category, r.quantity, r.unit, r.weight, r.totalWeight.toFixed(2), r.price, r.totalPrice, ready.includes(r.id) ? 'Siap' : 'Belum siap']),
      ['TOTAL', '', '', '', '', totalWeight.toFixed(2), '', totalPrice, ''],
    ];
    const csv = lines.map((l) => l.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n');
    try { await Share.share({ title: 'starterpack-rinjani.csv', message: csv }); } catch (e) { Alert.alert('Gagal membagikan', e.message); }
  }
  const sharedKg = rows.filter((r) => r.shared).reduce((s, r) => s + r.totalWeight, 0);

  return (
    <View>
      <PlannerTitle eyebrow="PERSIAPAN YANG MATANG, LANGKAH YANG TENANG" title="Kalkulator Starterpack" sub="Rencanakan kebutuhan, seimbangkan beban, dan siapkan seluruh tim." badge="Rinjani · via Sembalun" />

      <View style={g.settings}>
        <Setting label="Jumlah pendaki" value={trip.people} unit="orang" onChange={(v) => changeTrip('people', v)} />
        <Setting label="Durasi pendakian" value={trip.days} unit="hari" onChange={(v) => changeTrip('days', v)} />
        <Setting label="Lama bermalam" value={trip.nights} unit="malam" onChange={(v) => changeTrip('nights', v)} />
        <View style={{ width: '47%', flexGrow: 1, gap: 9 }}>
          <T s={9} lh={13.5} c={tc('#829274')}>Perkiraan musim</T>
          <TouchableOpacity style={[g.setting, { justifyContent: 'space-between', paddingHorizontal: 10 }]} onPress={() => setTrip({ ...trip, rainy: !trip.rainy })}>
            <T s={12} c={tc('#526942')}>{trip.rainy ? 'Musim hujan' : 'Musim kering'}</T>
            <Icon name="chevronDown" size={14} color={tc('#526942')} strokeWidth={2.2} />
          </TouchableOpacity>
        </View>
      </View>

      <Metrics items={[
        { label: 'TOTAL BERAT TIM', value: decimal(totalWeight), unit: 'kg', note: 'Termasuk makanan & air' },
        { label: 'RATA-RATA BEBAN', value: decimal(totalWeight / trip.people), unit: 'kg/orang', note: 'Asumsi dibagi merata' },
        { label: 'ESTIMASI BIAYA TIM', value: rupiah(totalPrice), big: 20, note: `${rupiah(Math.ceil(totalPrice / trip.people))} / orang` },
        { label: 'KESIAPAN PERLENGKAPAN', value: String(prepared.length), unit: `/ ${needed.length} jenis`, note: `${missingEssential} kebutuhan wajib belum siap`, bar: needed.length ? prepared.length / needed.length : 0 },
      ]} />

      <View style={g.callout}>
        <View style={g.calloutSym}><T f="serif" s={11} c={tc('#81956A')}>i</T></View>
        <View style={{ flex: 1 }}>
          <T s={9} lh={16.2} c={tc('#8B9B7B')}>
            <T f="medium" s={9} c={tc('#6E865A')}>Hitungan otomatis mengikuti rencana tim.</T> Jumlah, berat, dan biaya dapat diubah langsung pada tabel. Nilai yang diubah manual tetap dipakai sampai direset.
          </T>
          <TouchableOpacity disabled={!Object.keys(overrides).length} onPress={() => setOverrides({})} style={{ marginTop: 8, opacity: Object.keys(overrides).length ? 1 : 0.4 }}>
            <T s={9} lh={13.5} c={tc('#6E865A')} style={{ textDecorationLine: 'underline' }}>Reset hitungan</T>
          </TouchableOpacity>
        </View>
      </View>

      <View style={g.toolbar}>
        <View style={{ flex: 1 }}>
          <T f="serif" s={24} lh={36} c={G.text2}>Daftar perlengkapan</T>
          <T s={8} lh={12} c={tc('#9AA58C')} style={{ marginTop: 5 }}>{visible.length} dari {gearItems.length} jenis perlengkapan</T>
        </View>
        <TouchableOpacity style={g.solid} onPress={exportCsv}>
          <T s={9} lh={13.5} c={tc('#F0F5E7')}>Unduh CSV</T>
          <Icon name="download" size={14} color={tc('#F0F5E7')} />
        </TouchableOpacity>
      </View>

      <View style={g.filters}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ padding: 9, gap: 2 }} style={{ borderBottomWidth: 1, borderBottomColor: tc('#E8EDDF') }}>
          {CATS.map((name) => (
            <TouchableOpacity key={name} onPress={() => setCategory(name)} style={[g.cat, category === name && { backgroundColor: tc('#EEF4E2') }]}>
              <T f={category === name ? 'medium' : 'regular'} s={9} lh={13.5} c={category === name ? tc('#53703E') : tc('#96A288')}>{name}</T>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, padding: 12 }}>
          <TextInput value={search} onChangeText={setSearch} placeholder="Cari perlengkapan..." placeholderTextColor={tc('#A5AF98')} style={g.search} />
          <TouchableOpacity onPress={() => setOnlyMissing(!onlyMissing)} style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
            <Check on={onlyMissing} onPress={() => setOnlyMissing(!onlyMissing)} />
            <T s={8} lh={12} c={tc('#8A9A78')}>Belum siap saja</T>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView horizontal style={g.tableWrap} showsHorizontalScrollIndicator>
        <View>
          <View style={[g.tr, { backgroundColor: tc('#F6F8F2') }]}>
            {['Siap', 'Perlengkapan', 'Jumlah', 'Berat / unit', 'Total berat', 'Biaya / unit', 'Subtotal'].map((hd, i) => (
              <T key={hd} f="medium" s={9} lh={13.5} c={tc('#879A72')} style={[g.th, { width: COL[i] }]}>{hd}</T>
            ))}
          </View>
          {visible.map((row) => {
            const isReady = ready.includes(row.id) && row.quantity > 0;
            return (
              <View key={row.id} style={[g.tr, isReady && { backgroundColor: tc('#F7FAF1') }]}>
                <View style={[g.td, { width: COL[0] }]}>
                  <Check on={isReady} disabled={row.quantity === 0} onPress={() => setReady((p) => (p.includes(row.id) ? p.filter((x) => x !== row.id) : [...p, row.id]))} />
                </View>
                <View style={[g.td, { width: COL[1] }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                    <T f="medium" s={11} lh={16.5} c={G.text2}>{row.name}</T>
                    {row.essential && <View style={g.req}><T s={7} lh={10.5} c={tc('#9B9D6B')}>Wajib</T></View>}
                  </View>
                  <T s={9} lh={15.3} c={tc('#A2AD95')} style={{ marginTop: 4 }}>{row.note}</T>
                  <T s={8} lh={12} c={tc('#93A480')} style={{ marginTop: 7 }}>{row.category}  ·  {row.shared ? 'Kelompok' : 'Per pendaki'}</T>
                </View>
                <View style={[g.td, { width: COL[2] }]}>
                  <TextInput value={String(row.quantity)} onChangeText={(v) => update(row.id, 'quantity', v)} keyboardType="number-pad" style={[g.input, { width: 57 }]} />
                  <T s={8} lh={12} c={tc('#A0AD90')} style={{ marginTop: 5 }}>{row.unit}</T>
                </View>
                <View style={[g.td, { width: COL[3], flexDirection: 'row', alignItems: 'center', gap: 4 }]}>
                  <TextInput value={String(row.weight)} onChangeText={(v) => update(row.id, 'weight', v)} keyboardType="decimal-pad" style={[g.input, { width: 62 }]} />
                  <T s={8} lh={12} c={tc('#A0AD90')}>kg</T>
                </View>
                <T s={11} lh={16.5} c={tc('#718466')} style={[g.td, { width: COL[4] }]}>{decimal(row.totalWeight, 2)} <T s={8} c={tc('#A0AD90')}>kg</T></T>
                <View style={[g.td, { width: COL[5] }]}>
                  <TextInput value={String(row.price)} onChangeText={(v) => update(row.id, 'price', v)} keyboardType="number-pad" style={[g.input, { width: 96 }]} />
                </View>
                <T s={11} lh={16.5} c={tc('#718466')} style={[g.td, { width: COL[6] }]}>{rupiah(row.totalPrice)}</T>
              </View>
            );
          })}
          {!visible.length && <T s={10} c={tc('#9AA58C')} style={{ padding: 20 }}>Tidak ada perlengkapan yang cocok. Coba kategori atau kata kunci lain.</T>}
          <View style={[g.tr, { borderBottomWidth: 0 }]}>
            <View style={[g.td, { width: COL[0] + COL[1] + COL[2] + COL[3], paddingVertical: 17 }]}>
              <T f="medium" s={11} lh={16.5} c={tc('#5C7846')}>Total seluruh kategori  <T s={8} c={tc('#93A480')}>{trip.people} pendaki · {trip.days} hari / {trip.nights} malam</T></T>
            </View>
            <T f="medium" s={11} lh={16.5} c={tc('#5C7846')} style={[g.td, { width: COL[4], paddingVertical: 17 }]}>{decimal(totalWeight, 2)} kg</T>
            <View style={{ width: COL[5] }} />
            <T f="medium" s={11} lh={16.5} c={tc('#5C7846')} style={[g.td, { width: COL[6], paddingVertical: 17 }]}>{rupiah(totalPrice)}</T>
          </View>
        </View>
      </ScrollView>

      <View style={{ marginTop: 20, gap: 12 }}>
        <View style={g.note}>
          <T f="medium" s={11} lh={16.5} c={tc('#77915E')}>Pembagian beban kelompok</T>
          <T s={9} lh={17.1} c={tc('#98A589')} style={{ marginTop: 7 }}>
            Peralatan bersama: <T f="medium" s={9} c={tc('#77915E')}>{decimal(sharedKg)} kg</T>. Bagikan tenda, kompor, dan P3K sesuai kemampuan tim, bukan hanya secara merata.
          </T>
        </View>
        <View style={g.note}>
          <T f="medium" s={11} lh={16.5} c={tc('#77915E')}>Catatan perhitungan</T>
          <T s={9} lh={17.1} c={tc('#98A589')} style={{ marginTop: 7 }}>Harga contoh: sewa alat per malam (minimum 1 periode), logistik per unit. Tidak termasuk carrier, tiket, transportasi, porter, dan pemandu. Air dihitung untuk seluruh hari tanpa isi ulang.</T>
        </View>
      </View>
      <T s={8} lh={15.2} c={tc('#9AA68E')} style={{ marginTop: 24, paddingTop: 17, borderTopWidth: 1, borderTopColor: tc('#E0E6D6') }}>
        Simulasi perencanaan, bukan daftar keselamatan lengkap. Konfirmasi kebutuhan air, cuaca, perlengkapan, dan aturan terbaru kepada pengelola atau pemandu.
      </T>
    </View>
  );
}

const g = themed(() => ({
  settings: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 16, backgroundColor: tc('#fff'), borderWidth: 1, borderColor: tc('#E0E6D8'), borderRadius: 12, paddingVertical: 18, paddingHorizontal: 16 },
  setting: { height: 45.5, flexDirection: 'row', alignItems: 'center', backgroundColor: tc('#F8FAF4'), borderWidth: 1, borderColor: tc('#DEE5D3'), borderRadius: 6 },
  settingInput: { flex: 1, width: 40, height: '100%', paddingHorizontal: 11, fontFamily: F.medium, fontSize: 17, color: tc('#395330') },
  callout: { flexDirection: 'row', gap: 8, backgroundColor: tc('#F2F6EB'), borderWidth: 1, borderColor: tc('#DFE7D4'), borderRadius: 8, padding: 13 },
  calloutSym: { width: 19, height: 19, borderRadius: 10, borderWidth: 1, borderColor: tc('#A5B594'), alignItems: 'center', justifyContent: 'center' },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 24, marginBottom: 14 },
  solid: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: G.pineBtn, borderRadius: 7, paddingVertical: 11, paddingHorizontal: 12 },
  filters: { backgroundColor: tc('#fff'), borderWidth: 1, borderColor: tc('#E0E7D5'), borderTopLeftRadius: 10, borderTopRightRadius: 10 },
  cat: { paddingVertical: 8, paddingHorizontal: 10, borderRadius: 6 },
  search: { flex: 1, width: 60, height: 33.5, backgroundColor: tc('#FAFCF7'), borderWidth: 1, borderColor: tc('#E3E9DA'), borderRadius: 6, paddingHorizontal: 12, fontFamily: F.regular, fontSize: 9, color: G.text },
  check: { width: 14, height: 14, borderRadius: 3, borderWidth: 1, borderColor: tc('#B7C4A8'), backgroundColor: tc('#fff'), alignItems: 'center', justifyContent: 'center' },
  tableWrap: { backgroundColor: tc('#fff'), borderWidth: 1, borderTopWidth: 0, borderColor: tc('#E0E7D5'), borderBottomLeftRadius: 10, borderBottomRightRadius: 10 },
  tr: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: tc('#EDF1E5'), alignItems: 'center' },
  th: { padding: 13 },
  td: { paddingVertical: 15, paddingHorizontal: 13 },
  req: { backgroundColor: tc('#F2F1E6'), borderRadius: 3, paddingVertical: 3, paddingHorizontal: 5 },
  input: { height: 33, backgroundColor: tc('#FCFDF9'), borderWidth: 1, borderColor: tc('#E0E7D6'), borderRadius: 5, paddingHorizontal: 7, fontFamily: F.regular, fontSize: 10, color: tc('#61794F') },
  note: { backgroundColor: tc('#fff'), borderWidth: 1, borderColor: tc('#E2E9D9'), borderRadius: 9, padding: 15 },
}));