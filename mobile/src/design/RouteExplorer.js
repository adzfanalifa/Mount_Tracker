import React, { useState } from 'react';
import { View, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import Svg, { Defs, RadialGradient, LinearGradient, Stop, Rect, G as SvgG, Path, Ellipse, Text as SvgText, Polyline, Polygon, Circle, Line } from 'react-native-svg';
import { G, F, tc, themed } from '../theme';
import { T, Icon, PlannerTitle } from '../ui';
import { decimal, routeStops } from './expedition';

// Porting komponen RouteExplorer dari desain (peta jalur ilustratif Rinjani via Sembalun).

const currentKm = 14.2;
const routeLine = '98,350 138,336 162,351 189,320 223,310 253,283 277,293 295,263 326,251 355,259 382,240 405,266 442,290 467,262 485,253 501,223 527,210 543,191 563,177 580,160 608,161 624,134 645,130 660,104 685,81';
const completedLine = routeLine.split(' 543,191')[0];
function time(minutes) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours ? `${hours} jam` : '', rest ? `${rest} mnt` : ''].filter(Boolean).join(' ') || 'Titik awal';
}
const elevationX = (km) => 52 + (km / 21.2) * 650;
const elevationY = (e) => 172 - ((e - 1000) / 2800) * 140;
const profile = routeStops.map((p) => `${elevationX(p.km)},${elevationY(p.elevation)}`).join(' ');

function Metric({ label, value, unit, note, big = 26, bar, style }) {
  return (
    <View style={[r.metric, style]}>
      <T s={7} lh={10.5} ls={0.8} c={tc('#8B9D77')}>{label}</T>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 12, marginBottom: 8, flexWrap: 'wrap' }}>
        <T f="medium" s={big} lh={big * 1.1} ls={-0.8} c={G.text2}>{value}</T>
        {unit ? <T s={10} lh={11} c={tc('#8B9E77')}> {unit}</T> : null}
      </View>
      {bar != null && (
        <View style={{ height: 4, backgroundColor: tc('#D7E2C7'), borderRadius: 4, marginTop: 2, marginBottom: 7, overflow: 'hidden' }}>
          <View style={{ width: `${bar * 100}%`, height: 4, backgroundColor: tc('#7E9B5B'), borderRadius: 4 }} />
        </View>
      )}
      <T s={8} lh={12.8} c={tc('#93A080')}>{note}</T>
    </View>
  );
}
export function Metrics({ items }) {
  return (
    <View style={r.metrics}>
      {items.map((m, i) => (
        <Metric key={m.label} {...m} style={i % 2 === 1 && { borderLeftWidth: 1, borderLeftColor: tc('#D8E2C9') }} />
      ))}
    </View>
  );
}

export function RouteExplorer() {
  const [selected, setSelected] = useState(4);
  const [zoom, setZoom] = useState(1);
  const [topographic, setTopographic] = useState(true);
  const [tab, setTab] = useState('elevation');
  const stop = routeStops[selected];
  const width = 780 / zoom;
  const height = 430 / zoom;
  const viewX = Math.min(780 - width, Math.max(0, stop.x - width / 2));
  const viewY = Math.min(430 - height, Math.max(0, stop.y - height / 2));

  return (
    <View>
      <PlannerTitle eyebrow="KENALI MEDAN, RENCANAKAN LANGKAH" title="Rinjani via Sembalun" sub="Telusuri pos, karakter jalur, dan perubahan elevasi perjalananmu." badge="Jalur naik · Ilustrasi rute" />
      <Metrics items={[
        { label: 'JARAK RENCANA', value: '21,2', unit: 'km', note: 'Sembalun → Puncak' },
        { label: 'SELISIH KETINGGIAN', value: '2.570', unit: 'm', note: '1.156 → 3.726 mdpl' },
        { label: 'ESTIMASI WAKTU JALAN', value: '12', unit: 'jam', note: 'Tanpa istirahat & bermalam' },
        { label: 'TINGKAT KESULITAN', value: 'Menantang', big: 25, note: '6 titik · savana hingga pasir' },
      ]} />

      {/* peta */}
      <View style={r.map}>
        <Svg width="100%" height="100%" viewBox={`${viewX} ${viewY} ${width} ${height}`} style={StyleSheet.absoluteFill}>
          <Defs>
            <RadialGradient id="terrain" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={tc('#b6c59c')} />
              <Stop offset="1" stopColor={tc('#e8eddc')} />
            </RadialGradient>
          </Defs>
          <Rect width="780" height="430" fill={topographic ? 'url(#terrain)' : tc('#f0f4e9')} />
          {topographic && (
            <SvgG fill="none" stroke={tc('#94a77e')} strokeWidth="1" opacity={0.38}>
              {Array.from({ length: 15 }, (_, i) => (
                <Path key={i} d={`M ${250 - i * 31} ${440 + i * 5} C ${10 - i * 15} ${260 - i * 10}, ${450 - i * 12} ${335 - i * 12}, ${360 - i * 12} ${150 - i * 13} S ${615 - i * 13} ${180 - i * 17}, ${690 + i * 20} ${-100 + i * 10}`} />
              ))}
              {Array.from({ length: 8 }, (_, i) => (
                <Ellipse key={`s${i}`} cx="676" cy="81" rx={36 + i * 24} ry={22 + i * 19} transform="rotate(-25 676 81)" />
              ))}
              <Path d="M0 215Q90 190 162 250T312 180M28 430Q61 325 0 292M512 430Q530 350 780 300" stroke={tc('#819e6a')} strokeWidth="2" />
              <Path d="M0 190Q80 230 135 200T230 162" stroke={tc('#a0bdba')} strokeWidth="5" opacity={0.8} />
            </SvgG>
          )}
          <SvgG fill={tc('#6f865b')} fontFamily={F.regular} fontSize="10" letterSpacing="2" opacity={0.7}>
            <SvgText x="114" y="188">SAVANA SEMBALUN</SvgText>
            <SvgText x="371" y="370">BUKIT PENYESALAN</SvgText>
            <SvgText x="490" y="100" transform="rotate(-25 490 100)">PUNGGUNGAN RINJANI</SvgText>
          </SvgG>
          <Polyline points={routeLine} stroke={tc('#fff')} strokeWidth="9" strokeLinejoin="round" strokeLinecap="round" fill="none" />
          <Polyline points={routeLine} stroke={tc('#8a9e70')} strokeWidth="4" strokeDasharray="6 7" strokeLinecap="round" fill="none" />
          <Polyline points={completedLine} stroke={tc('#355f3c')} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" fill="none" />
          {routeStops.map((p, i) => (
            <SvgG key={p.id} onPress={() => setSelected(i)}>
              {selected === i && <Circle cx={p.x} cy={p.y} r="22" fill={tc('#355f3c')} fillOpacity={0.09} stroke={tc('#355f3c')} strokeOpacity={0.33} />}
              <Circle cx={p.x} cy={p.y} r="12" fill={selected === i ? tc('#355f3c') : tc('#fff')} stroke={tc('#44673c')} strokeWidth="2" />
              <SvgText x={p.x} y={p.y + 4} textAnchor="middle" fontSize="10" fontFamily={F.semi} fill={selected === i ? tc('#fff') : tc('#355f3c')}>
                {i === 0 ? 'S' : i === 5 ? 'P' : String(i)}
              </SvgText>
              <SvgText x={p.x} y={p.y + (i === 3 ? 31 : -24)} textAnchor="middle" fill={tc('#edf2e2')} stroke={tc('#edf2e2')} strokeWidth="4" fontFamily={F.semi} fontSize="11">{p.short}</SvgText>
              <SvgText x={p.x} y={p.y + (i === 3 ? 31 : -24)} textAnchor="middle" fill={tc('#344c2d')} fontFamily={F.semi} fontSize="11">{p.short}</SvgText>
              {i === 5 && <SvgText x={p.x} y={p.y + 30} textAnchor="middle" fontSize="10" fontFamily={F.regular} fill={tc('#667f50')}>3.726 mdpl</SvgText>}
            </SvgG>
          ))}
          <Circle cx="527" cy="210" r="14" fill={tc('#b7ceee')} fillOpacity={0.44} />
          <Circle cx="527" cy="210" r="6" fill={tc('#5a85ac')} stroke="white" strokeWidth="2" />
          <Rect x="476" y="228" width="102" height="25" rx="6" fill={tc('#fff')} />
          <SvgText x="527" y="244" fontFamily={F.regular} textAnchor="middle" fontSize="9" fill={tc('#456580')}>Kamu · km 14,2</SvgText>
        </Svg>

        <View style={r.toolbar}>
          <View style={r.mode}>
            {[['Topografi ilustratif', true], ['Skema', false]].map(([label, val]) => (
              <TouchableOpacity key={label} onPress={() => setTopographic(val)} style={[r.modeBtn, topographic === val && { backgroundColor: tc('#E6EDDC') }]}>
                <T s={8} lh={12} c={topographic === val ? tc('#617C48') : tc('#9AA98B')}>{label}</T>
              </TouchableOpacity>
            ))}
          </View>
        </View>
        <View style={r.legend}>
          {[['Sudah dilalui', tc('#355F3C'), false], ['Rencana jalur', tc('#8A9E70'), true], ['Lokasi simulasi', tc('#5A85AC'), 'dot']].map(([label, col, kind]) => (
            <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <View style={kind === 'dot' ? { width: 6, height: 6, borderRadius: 3, backgroundColor: col } : { width: 12, height: 3, borderRadius: 5, backgroundColor: col, opacity: kind ? 0.8 : 1 }} />
              <T s={6} lh={9} c={tc('#8F9E80')}>{label}</T>
            </View>
          ))}
        </View>
        <View style={r.zoom}>
          <TouchableOpacity disabled={zoom >= 2} onPress={() => setZoom((v) => Math.min(2, v + 0.25))} style={r.zoomBtn}><T s={18} lh={22} c={tc('#71885B')} style={zoom >= 2 && { opacity: 0.35 }}>+</T></TouchableOpacity>
          <TouchableOpacity disabled={zoom <= 1} onPress={() => setZoom((v) => Math.max(1, v - 0.25))} style={r.zoomBtn}><T s={18} lh={22} c={tc('#71885B')} style={zoom <= 1 && { opacity: 0.35 }}>−</T></TouchableOpacity>
          <TouchableOpacity onPress={() => setZoom(1)} style={[r.zoomBtn, { borderTopWidth: 1, borderTopColor: tc('#E2E9D9') }]}><T s={7} lh={10.5} c={tc('#71885B')}>Reset</T></TouchableOpacity>
        </View>
      </View>

      {/* titik terpilih */}
      <View style={r.selected}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <T f="semi" s={6} lh={9} ls={1.1} c={G.eyebrow}>TITIK TERPILIH · {stop.short.toUpperCase()}</T>
            <T f="serif" s={25} lh={37.5} c={G.text2} style={{ marginTop: 6 }}>{stop.name}</T>
          </View>
          <View style={r.alt}><T s={8} lh={12} c={tc('#819A62')}>{decimal(stop.elevation, 0)} mdpl</T></View>
        </View>
        <T s={10} lh={19} c={tc('#94A085')} style={{ marginTop: 11 }}>{stop.description}</T>
        <View style={r.facts}>
          {[['DARI TITIK AWAL', `${decimal(stop.km)} km`], ['KARAKTER MEDAN', stop.terrain], ['FASILITAS ILUSTRATIF', stop.facilities.join(' · ')]].map(([a, b]) => (
            <View key={a} style={{ width: '45%', flexGrow: 1 }}>
              <T s={6} lh={9} ls={1} c={tc('#A1AD92')}>{a}</T>
              <T f="medium" s={9} lh={15.3} c={tc('#70865B')} style={{ marginTop: 7 }}>{b}</T>
            </View>
          ))}
        </View>
        <View style={r.caution}>
          <View style={r.cautionMark}><T s={8} lh={11} c={tc('#A3966D')}>!</T></View>
          <T s={9} lh={16.2} c={tc('#A3966D')} style={{ flex: 1 }}>{stop.caution}</T>
        </View>
      </View>

      {/* daftar pos */}
      <View style={r.panel}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <T f="serif" s={25} lh={37.5} c={G.text2}>Pos & checkpoint</T>
          <T s={8} lh={12} c={tc('#A0AD90')}>6 titik</T>
        </View>
        <View style={r.current}>
          <View style={r.pulse} />
          <View>
            <T f="medium" s={9} lh={13.5} c={tc('#7896AC')}>Lokasi simulasi · 14,2 km</T>
            <T s={8} lh={12} c={tc('#9DB0BF')} style={{ marginTop: 5 }}>1,8 km menuju Plawangan</T>
          </View>
        </View>
        {routeStops.map((p, i) => {
          const passed = p.km <= currentKm;
          return (
            <TouchableOpacity key={p.id} onPress={() => setSelected(i)} style={[r.cpRow, selected === i && { backgroundColor: tc('#F0F5E7') }]}>
              {i < routeStops.length - 1 && <View style={[r.cpLine, passed && routeStops[i + 1].km <= currentKm && { backgroundColor: tc('#9DB287') }]} />}
              <View style={[r.index, !passed && { backgroundColor: tc('#fff'), borderColor: tc('#C9D6B9') }]}>
                {passed ? <Icon name="check" size={11} color={tc('#fff')} strokeWidth={2.4} /> : <T s={9} lh={13.5} c={tc('#8CA576')}>{i === 5 ? 'P' : i}</T>}
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 5 }}>
                  <T s={9} lh={13.5} c={tc('#8FA17C')}>{p.short}</T>
                  <T s={7} lh={10.5} ls={0.5} c={tc('#A7B297')}>{passed ? 'Dilewati' : 'Di depan'}</T>
                </View>
                <T f="medium" s={11} lh={16.5} c={G.text2} style={{ marginTop: 5 }}>{p.name}</T>
                <T s={9} lh={13.5} c={tc('#9EAB90')} style={{ marginTop: 6 }}>{decimal(p.elevation, 0)} mdpl  ·  km {decimal(p.km)}</T>
              </View>
            </TouchableOpacity>
          );
        })}
        <View style={r.checklist}>
          <T f="medium" s={10} lh={15} c={tc('#809667')}>Sebelum melanjutkan</T>
          <T s={9} lh={16.2} c={tc('#A0AD90')} style={{ marginTop: 6 }}>Periksa cuaca, kondisi tim, dan arahan petugas. Jangan memaksakan summit.</T>
        </View>
      </View>

      {/* tab profil elevasi / segmen */}
      <View style={r.tabs}>
        {[['elevation', 'Profil elevasi'], ['segments', 'Detail tiap segmen']].map(([id, label]) => (
          <TouchableOpacity key={id} onPress={() => setTab(id)} style={[r.tab, tab === id && { backgroundColor: tc('#EDF3E2') }]}>
            <T s={9} lh={13.5} c={tab === id ? tc('#66834D') : tc('#9CAB8C')}>{label}</T>
          </TouchableOpacity>
        ))}
      </View>
      {tab === 'elevation' ? (
        <View style={r.elev}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <T f="medium" s={10} lh={15} c={G.text2}>Setiap tanjakan, satu langkah lebih dekat.</T>
              <T s={8} lh={13.6} c={tc('#A0AD90')} style={{ marginTop: 7 }}>Pilih titik pada grafik untuk melihat informasi pos yang sama pada peta.</T>
            </View>
            <View style={{ minWidth: 61, maxWidth: 90 }}>
              <T f="medium" s={14} lh={21} c={tc('#819966')} numberOfLines={1}>+2.570 m</T>
              <T s={6} lh={9} c={tc('#A6B197')} style={{ marginTop: 5 }}>selisih elevasi awal–akhir</T>
            </View>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 16 }}>
            <Svg width={460} height={135} viewBox="0 0 750 220">
              <Defs>
                <LinearGradient id="area" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={tc('#9bb778')} stopOpacity={0.6} />
                  <Stop offset="1" stopColor={tc('#e9f0df')} stopOpacity={0.15} />
                </LinearGradient>
              </Defs>
              {[1200, 2000, 2800, 3600].map((e) => (
                <SvgG key={e}>
                  <Line x1="52" x2="702" y1={elevationY(e)} y2={elevationY(e)} stroke={tc('#e4eada')} strokeDasharray="4 5" />
                  <SvgText x="6" y={elevationY(e) + 3} fontSize="9" fontFamily={F.regular} fill={tc('#98a38b')}>{`${decimal(e, 0)} m`}</SvgText>
                </SvgG>
              ))}
              <Polygon points={`52,180 ${profile} 702,180`} fill="url(#area)" />
              <Polyline points={profile} fill="none" stroke={tc('#78965c')} strokeWidth="2.5" strokeLinejoin="round" />
              {routeStops.map((p, i) => (
                <SvgG key={p.id} onPress={() => setSelected(i)}>
                  {selected === i && <Line x1={elevationX(p.km)} x2={elevationX(p.km)} y1={elevationY(p.elevation)} y2="180" stroke={tc('#9cb782')} strokeDasharray="4 4" />}
                  <Circle cx={elevationX(p.km)} cy={elevationY(p.elevation)} r={selected === i ? 7 : 4} stroke={tc('#fff')} strokeWidth="2" fill={selected === i ? tc('#315f39') : tc('#92ab77')} />
                  <SvgText x={elevationX(p.km)} y="198" fontSize="9" fontFamily={F.regular} textAnchor="middle" fill={tc('#728365')}>{p.short}</SvgText>
                  <SvgText x={elevationX(p.km)} y="213" fontSize="8" fontFamily={F.regular} textAnchor="middle" fill={tc('#a0aa93')}>{`${decimal(p.km)} km`}</SvgText>
                </SvgG>
              ))}
            </Svg>
          </ScrollView>
        </View>
      ) : (
        <ScrollView horizontal style={r.segWrap} showsHorizontalScrollIndicator={false}>
          <View>
            <View style={r.segRow}>
              {['Segmen pendakian', 'Jarak', 'Perubahan elevasi', 'Estimasi jalan', 'Karakter medan', 'Detail'].map((hd, i) => (
                <T key={hd} f="medium" s={9} lh={13.5} c={tc('#879A72')} style={[r.segCell, { width: SEG_W[i] }]}>{hd}</T>
              ))}
            </View>
            {routeStops.slice(1).map((p, i) => (
              <View key={p.id} style={r.segRow}>
                <View style={[r.segCell, { width: SEG_W[0] }]}>
                  <T f="medium" s={11} lh={16.5} c={G.text2}>{routeStops[i].short} → {p.short}</T>
                  <T s={9} lh={15.3} c={tc('#A2AD95')} style={{ marginTop: 4 }}>{routeStops[i].name} → {p.name}</T>
                </View>
                <T s={11} lh={16.5} c={tc('#718466')} style={[r.segCell, { width: SEG_W[1] }]}>{decimal(p.km - routeStops[i].km)} km</T>
                <T s={11} lh={16.5} c={tc('#718466')} style={[r.segCell, { width: SEG_W[2] }]}>+{decimal(p.elevation - routeStops[i].elevation, 0)} m</T>
                <T s={11} lh={16.5} c={tc('#718466')} style={[r.segCell, { width: SEG_W[3] }]}>{time(p.duration)}</T>
                <T s={11} lh={16.5} c={tc('#718466')} style={[r.segCell, { width: SEG_W[4] }]}>{p.terrain}</T>
                <View style={[r.segCell, { width: SEG_W[5] }]}>
                  <TouchableOpacity onPress={() => setSelected(i + 1)} style={r.segBtn}><T s={9} c={tc('#66834D')}>{selected === i + 1 ? 'Dipilih' : 'Lihat pos'}</T></TouchableOpacity>
                </View>
              </View>
            ))}
            <View style={[r.segRow, { borderBottomWidth: 0 }]}>
              <T f="medium" s={11} c={tc('#5C7846')} style={[r.segCell, { width: SEG_W[0] }]}>Total rencana naik</T>
              <T f="medium" s={11} c={tc('#5C7846')} style={[r.segCell, { width: SEG_W[1] }]}>21,2 km</T>
              <T f="medium" s={11} c={tc('#5C7846')} style={[r.segCell, { width: SEG_W[2] }]}>+2.570 m</T>
              <T f="medium" s={11} c={tc('#5C7846')} style={[r.segCell, { width: SEG_W[3] }]}>12 jam</T>
              <T f="medium" s={11} c={tc('#5C7846')} style={[r.segCell, { width: SEG_W[4] + SEG_W[5] }]}>Tanpa istirahat dan bermalam</T>
            </View>
          </View>
        </ScrollView>
      )}
      <T s={8} lh={15.2} c={tc('#9AA68E')} style={r.disclaimer}>
        Peta, jarak, elevasi, fasilitas, dan durasi di atas adalah data simulasi perencanaan, bukan data navigasi atau kondisi jalur terkini. Tidak menggunakan GPS langsung. Gunakan peta resmi/offline yang terverifikasi dan ikuti arahan pengelola serta pemandu.
      </T>
    </View>
  );
}
const SEG_W = [210, 80, 110, 100, 170, 100];

export const r = themed(() => ({
  metrics: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 24, backgroundColor: tc('#EDF2E3'), borderWidth: 1, borderColor: tc('#DFE7D2'), borderRadius: 12, paddingVertical: 20, paddingHorizontal: 4, marginVertical: 16 },
  metric: { width: '50%', paddingHorizontal: 15 },
  map: { height: 312, backgroundColor: tc('#E3EAD6'), borderWidth: 1, borderColor: tc('#D9E2CD'), borderRadius: 12, overflow: 'hidden' },
  toolbar: { position: 'absolute', top: 12, left: 12, right: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  mode: { flexDirection: 'row', gap: 3, padding: 3, backgroundColor: tc('rgba(255,255,255,0.94)'), borderWidth: 1, borderColor: tc('#DCE5D0'), borderRadius: 7 },
  modeBtn: { paddingVertical: 8, paddingHorizontal: 10, borderRadius: 4 },
  legend: { position: 'absolute', left: 12, bottom: 12, flexDirection: 'row', gap: 9, backgroundColor: tc('rgba(255,255,255,0.94)'), borderWidth: 1, borderColor: tc('#E1E7D9'), borderRadius: 6, padding: 8 },
  zoom: { position: 'absolute', right: 12, bottom: 12, width: 31, backgroundColor: tc('#fff'), borderWidth: 1, borderColor: tc('#DCE5CF'), borderRadius: 6 },
  zoomBtn: { height: 27, alignItems: 'center', justifyContent: 'center' },
  selected: { marginTop: 16, backgroundColor: tc('#fff'), borderWidth: 1, borderColor: tc('#E0E7D5'), borderRadius: 10, padding: 17 },
  alt: { backgroundColor: tc('#EFF4E6'), borderRadius: 6, padding: 7 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 15, marginTop: 20, paddingTop: 17, borderTopWidth: 1, borderTopColor: tc('#ECF0E5') },
  caution: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', backgroundColor: tc('#F7F4E8'), borderRadius: 5, padding: 11, marginTop: 17 },
  cautionMark: { width: 14, height: 14, borderRadius: 7, borderWidth: 1, borderColor: tc('#C0B88D'), alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  panel: { marginTop: 16, backgroundColor: tc('#fff'), borderWidth: 1, borderColor: tc('#E0E7D5'), borderRadius: 12, paddingVertical: 20, paddingHorizontal: 16 },
  current: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: tc('#EFF4F7'), borderWidth: 1, borderColor: tc('#E3EBEF'), borderRadius: 7, paddingVertical: 13, paddingHorizontal: 11, marginVertical: 18 },
  pulse: { width: 6, height: 6, borderRadius: 3, backgroundColor: tc('#789AB6'), shadowColor: tc('#789AB6'), shadowOpacity: 0.3, shadowRadius: 4 },
  cpRow: { flexDirection: 'row', gap: 12, paddingVertical: 15, paddingHorizontal: 10, borderRadius: 7 },
  cpLine: { position: 'absolute', left: 22.5, top: 45, bottom: -17, width: 1, backgroundColor: tc('#C9D6B9') },
  index: { width: 26, height: 26, borderRadius: 13, marginTop: 2, backgroundColor: tc('#8CA576'), borderWidth: 1, borderColor: tc('#8CA576'), alignItems: 'center', justifyContent: 'center' },
  checklist: { marginTop: 16, backgroundColor: tc('#F5F7F0'), borderRadius: 7, padding: 14 },
  tabs: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 18, backgroundColor: tc('#fff'), borderWidth: 1, borderBottomWidth: 0, borderColor: tc('#E0E7D5'), borderTopLeftRadius: 10, borderTopRightRadius: 10, padding: 6 },
  tab: { paddingVertical: 10, paddingHorizontal: 12, borderRadius: 6 },
  elev: { backgroundColor: tc('#fff'), borderWidth: 1, borderColor: tc('#E0E7D5'), borderBottomLeftRadius: 10, borderBottomRightRadius: 10, paddingTop: 18, paddingHorizontal: 12, paddingBottom: 8 },
  segWrap: { backgroundColor: tc('#fff'), borderWidth: 1, borderColor: tc('#E0E7D5'), borderBottomLeftRadius: 10, borderBottomRightRadius: 10 },
  segRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: tc('#EDF1E5'), alignItems: 'center' },
  segCell: { paddingVertical: 15, paddingHorizontal: 13 },
  segBtn: { alignSelf: 'flex-start', backgroundColor: tc('#EDF3E2'), borderRadius: 6, paddingVertical: 6, paddingHorizontal: 10 },
  disclaimer: { marginTop: 24, paddingTop: 17, borderTopWidth: 1, borderTopColor: tc('#E0E6D6') },
}));