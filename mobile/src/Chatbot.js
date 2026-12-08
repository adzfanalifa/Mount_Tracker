import React, { useEffect, useRef, useState } from 'react';
import { View, ScrollView, TextInput, TouchableOpacity, KeyboardAvoidingView, Animated, StyleSheet } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { G, F } from './theme';
import { useApp } from './store';
import { T, Icon, Eyebrow, TopBar } from './ui';
import { progressOf } from './design/progress';
import { api } from './api';

// Asisten Pendakian (chat bot AI).
// Pesan dikirim ke backend (POST /chat). Backend yang memanggil AI (Gemini / OpenAI / Claude),
// jadi API key tidak pernah ada di aplikasi. Jika AI belum diatur di server, dipakai jawaban contoh.

// ------------------------------------------------------------------ ikon chat
export function ChatIcon({ size = 22, color = '#fff' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M4 5h16v11H9l-5 4Z" />
      <Circle cx="9" cy="10.5" r="0.6" fill={color} />
      <Circle cx="12" cy="10.5" r="0.6" fill={color} />
      <Circle cx="15" cy="10.5" r="0.6" fill={color} />
    </Svg>
  );
}

// Tombol bulat melayang (dipasang di App.js, tampil di semua tab utama).
export function ChatFab({ onPress, bottom = 90 }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={[c.fab, { bottom }]} accessibilityLabel="Buka Asisten Pendakian">
      <ChatIcon size={22} />
      <View style={c.fabDot} />
    </TouchableOpacity>
  );
}

// ------------------------------------------------------------------ jawaban contoh
const SUGGESTIONS = [
  'Bagaimana cuaca di puncak?',
  'Apa saja yang perlu dibawa?',
  'Tips mencegah altitude sickness',
  'Apa yang harus dilakukan jika tersesat?',
  'Berapa jauh ke pos berikutnya?',
];

const has = (t, words) => words.some((w) => t.includes(w));

function demoReply(message, ctx) {
  const t = message.toLowerCase();
  const m = ctx.mountain;
  const nama = m ? m.name : 'gunung tujuanmu';

  if (has(t, ['cuaca', 'hujan', 'suhu', 'dingin', 'angin'])) {
    return {
      text: `Cuaca di ${nama} bisa berubah cepat, terutama setelah siang. Umumnya:\n• Pagi cerah, kabut naik mulai siang\n• Suhu puncak bisa di bawah 10° saat dini hari\n• Bawa jas hujan dan lapisan hangat walau cuaca pagi cerah\n\nPrakiraan per jam ada di kartu Cuaca Puncak.`,
      action: { label: 'Lihat Monitor Kesehatan & Cuaca', screen: 'Health' },
    };
  }
  if (has(t, ['bawa', 'perlengkapan', 'packing', 'starterpack', 'barang', 'logistik'])) {
    return {
      text: 'Perlengkapan inti pendakian:\n• Carrier + rain cover\n• Jaket tahan angin & lapisan fleece\n• Headlamp + baterai cadangan\n• Air minimal 2 L/hari, makanan & snack energi\n• P3K pribadi, obat rutin\n• Sleeping bag, matras, tenda (jika camp)\n\nJumlah pastinya bisa dihitung dari lama pendakian dan jumlah orang.',
      action: { label: 'Buka Kalkulator Starterpack', screen: 'Starterpack' },
    };
  }
  if (has(t, ['altitude', 'aklimatisasi', 'pusing', 'mual', 'ketinggian', 'ams', 'sesak'])) {
    return {
      text: 'Gejala altitude sickness: pusing, mual, lemas, sulit tidur. Cara mencegah:\n• Naik perlahan, istirahat 5–10 menit tiap jam\n• Minum cukup air, hindari alkohol\n• Makan karbohidrat\n• Jika gejala memburuk (sesak, bingung, batuk berat), segera TURUN dan minta bantuan.\n\nPantau SpO2 di Monitor Kesehatan. Di bawah 90% berarti perlu istirahat.',
      action: { label: 'Cek Monitor Kesehatan', screen: 'Health' },
    };
  }
  if (has(t, ['tersesat', 'hilang', 'darurat', 'sos', 'tolong', 'cedera', 'luka'])) {
    return {
      text: 'Jika tersesat, ingat STOP:\n• Stop: berhenti, jangan panik\n• Think: ingat jalur terakhir yang dilalui\n• Observe: cari penanda jalur, sumber suara, arah aliran air\n• Plan: tetap di tempat aman bila ragu\n\nKirim sinyal darurat agar lokasimu tercatat, lalu hubungi Basarnas 115.',
      action: { label: 'Kirim Sinyal Darurat', screen: 'Emergency', danger: true },
    };
  }
  if (has(t, ['pos', 'jarak', 'jauh', 'jalur', 'rute', 'puncak'])) {
    const p = ctx.progress;
    if (ctx.trip && ctx.trip.status === 'active') {
      return { text: `Progres pendakianmu ${p.pct}%.\nPos berikutnya: ${p.next}\n${p.left}.\n\nJaga ritme dan istirahat di setiap pos.`, action: { label: 'Buka Peta Jalur', screen: 'Maps' } };
    }
    return {
      text: `Belum ada pendakian aktif. ${ctx.trip ? `Rencanamu: ${ctx.trip.trailName}.` : `Untuk ${nama}, lihat pilihan jalur dan pos di Peta Jalur.`}\nSetelah menekan Mulai Pendakian, saya bisa memberi tahu jarak ke pos berikutnya.`,
      action: { label: 'Buka Peta Jalur', screen: 'Maps' },
    };
  }
  if (has(t, ['air', 'minum', 'hidrasi', 'haus'])) {
    return { text: 'Minum sedikit-sedikit tapi sering, sekitar 250 ml setiap 30–45 menit saat mendaki. Urine yang gelap berarti kamu kurang minum.' };
  }
  if (/\b(halo|hai|hi|hello|pagi|siang|sore|malam)\b/.test(t)) {
    return { text: `Halo ${ctx.name}! Ada yang bisa saya bantu untuk pendakianmu ke ${nama}?` };
  }
  return {
    text: 'Saya bisa bantu soal cuaca, perlengkapan, jalur & pos, kesehatan di ketinggian, dan kondisi darurat. Coba pilih salah satu pertanyaan di bawah.',
  };
}

// Data aplikasi yang ikut dikirim supaya jawaban AI sesuai kondisi pendaki.
function buildContext(ctx) {
  const { mountain: m, trip, progress: p, health: h } = ctx;
  const out = { name: ctx.name, time: new Date().toString().slice(0, 21) };
  if (m) { out.mountain = m.name; out.elevation = m.elevationMdpl; }
  if (trip) {
    out.trail = trip.trailName;
    out.tripStatus = trip.status === 'active' ? 'sedang mendaki' : 'direncanakan, belum mulai';
    if (trip.status === 'active') { out.progress = `${p.pct}%`; out.nextCheckpoint = p.next; out.distanceLeft = p.left; }
  } else {
    out.tripStatus = 'belum ada rencana pendakian';
  }
  if (h) {
    const parts = [];
    if (h.bpm != null) parts.push(`detak ${h.bpm} bpm`);
    if (h.spo2 != null) parts.push(`SpO2 ${h.spo2}%`);
    if (h.temperatureC != null) parts.push(`suhu tubuh ${h.temperatureC}°C`);
    if (h.steps != null) parts.push(`${h.steps} langkah`);
    if (parts.length) out.health = parts.join(', ');
  }
  return out;
}

const CHAT_TIMEOUT_MS = 60000;

// Kirim ke backend. Hasil: { text, action, mode: 'ai' | 'demo' }.
async function askAssistant(message, ctx, history) {
  if (!api.token) return { ...demoReply(message, ctx), mode: 'demo' };
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), CHAT_TIMEOUT_MS) : null;
  let res;
  try {
    res = await fetch(`${api.baseUrl}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: `Bearer ${api.token}` },
      body: JSON.stringify({ message, history, context: buildContext(ctx) }),
      signal: ctrl ? ctrl.signal : undefined,
    });
  } catch (e) {
    throw new Error(e && e.name === 'AbortError' ? 'AI terlalu lama menjawab' : 'tidak dapat terhubung ke server');
  } finally {
    if (timer) clearTimeout(timer);
  }
  let json = null;
  try { json = await res.json(); } catch (e) { /* bukan JSON */ }
  // 404 = backend belum punya /chat, 503 = AI belum diatur di .env -> pakai jawaban contoh
  if (res.status === 404 || res.status === 503) return { ...demoReply(message, ctx), mode: 'demo', note: json && json.message };
  if (res.status === 401) throw new Error('sesi berakhir, silakan login ulang');
  if (!json || !json.success) throw new Error((json && json.message) || `server membalas status ${res.status}`);
  return { text: json.data.reply, action: json.data.action || null, mode: 'ai' };
}

// ------------------------------------------------------------------ komponen kecil
const pad = (n) => String(n).padStart(2, '0');
const hhmm = (d) => `${pad(d.getHours())}.${pad(d.getMinutes())}`;
let seq = 0;
const newId = () => `m${Date.now()}_${seq++}`;

function BotAvatar({ size = 30 }) {
  return (
    <View style={[c.botAvatar, { width: size, height: size, borderRadius: size / 2 }]}>
      <Icon name="leaf" size={size * 0.5} color="#fff" />
    </View>
  );
}

function TypingDots() {
  const dots = [useRef(new Animated.Value(0.3)).current, useRef(new Animated.Value(0.3)).current, useRef(new Animated.Value(0.3)).current];
  useEffect(() => {
    const anims = dots.map((v, i) => Animated.loop(Animated.sequence([
      Animated.delay(i * 160),
      Animated.timing(v, { toValue: 1, duration: 300, useNativeDriver: true }),
      Animated.timing(v, { toValue: 0.3, duration: 300, useNativeDriver: true }),
      Animated.delay((2 - i) * 160),
    ])));
    anims.forEach((a) => a.start());
    return () => anims.forEach((a) => a.stop());
  }, []);
  return (
    <View style={[c.row, { justifyContent: 'flex-start' }]}>
      <BotAvatar />
      <View style={[c.bubble, c.botBubble, { flexDirection: 'row', gap: 5, paddingVertical: 14 }]}>
        {dots.map((v, i) => <Animated.View key={i} style={[c.dot, { opacity: v }]} />)}
      </View>
    </View>
  );
}

function Bubble({ msg, onAction }) {
  const mine = msg.from === 'user';
  return (
    <View style={[c.row, { justifyContent: mine ? 'flex-end' : 'flex-start' }]}>
      {!mine && <BotAvatar />}
      <View style={{ maxWidth: '80%' }}>
        <View style={[c.bubble, mine ? c.userBubble : c.botBubble, msg.error && c.errBubble]}>
          <T s={12} lh={19} c={mine ? '#fff' : G.text2}>{msg.text}</T>
          {msg.action && (
            <TouchableOpacity onPress={() => onAction(msg.action)} style={[c.action, msg.action.danger && { borderColor: G.clayBorder }]}>
              <T f="medium" s={11} c={msg.action.danger ? G.clay : G.fernDark} style={{ flexShrink: 1 }}>{msg.action.label}</T>
              <Icon name="arrow" size={14} color={msg.action.danger ? G.clay : G.fernDark} />
            </TouchableOpacity>
          )}
        </View>
        <T s={8} c="#A3AD96" style={{ marginTop: 4, alignSelf: mine ? 'flex-end' : 'flex-start', marginHorizontal: 4 }}>{hhmm(msg.at)}</T>
      </View>
    </View>
  );
}

// ------------------------------------------------------------------ layar
export function Chatbot({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user, activeTrip, plannedTrip, mountains, findMountain, selectedMountainId, health } = useApp();
  const trip = activeTrip || plannedTrip;
  const mountain = (trip && trip.mountain)
    || (selectedMountainId && findMountain && findMountain(selectedMountainId))
    || mountains[0] || null;
  const name = String((user && user.name) || 'Pendaki').split(/\s+/)[0];
  const ctx = { name, mountain, trip, progress: progressOf(trip), health: health && health.latest };

  const greeting = () => ({
    id: newId(), from: 'bot', at: new Date(),
    text: `Halo ${name}! 👋 Saya Asisten Pendakian. Tanyakan apa saja soal cuaca, perlengkapan, jalur, atau kesehatan selama mendaki${mountain ? ` ${mountain.name}` : ''}.`,
  });
  const [messages, setMessages] = useState(() => [greeting()]);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const [mode, setMode] = useState(null); // null = belum tahu, 'ai' | 'demo'
  const scrollRef = useRef(null);
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);

  const scrollEnd = () => setTimeout(() => scrollRef.current && scrollRef.current.scrollToEnd({ animated: true }), 50);

  const send = async (raw) => {
    const msg = String(raw != null ? raw : text).trim();
    if (!msg || typing) return;
    // riwayat untuk AI: tanpa sapaan pembuka dan tanpa pesan error
    const history = messages.slice(1).filter((m) => !m.error).map((m) => ({ role: m.from === 'user' ? 'user' : 'assistant', text: m.text }));
    setText('');
    setMessages((list) => [...list, { id: newId(), from: 'user', text: msg, at: new Date() }]);
    setTyping(true);
    scrollEnd();
    try {
      const r = await askAssistant(msg, ctx, history);
      if (!alive.current) return;
      setMode(r.mode);
      setMessages((list) => [...list, { id: newId(), from: 'bot', at: new Date(), text: r.text, action: r.action }]);
    } catch (e) {
      if (!alive.current) return;
      setMessages((list) => [...list, { id: newId(), from: 'bot', error: true, at: new Date(), text: `Maaf, asisten sedang tidak bisa dihubungi (${e.message}). Coba lagi sebentar.` }]);
    } finally {
      if (alive.current) { setTyping(false); scrollEnd(); }
    }
  };

  const onAction = (a) => {
    if (a.screen === 'Emergency') navigation.navigate('Emergency');
    else navigation.navigate('Main', { screen: a.screen });
  };
  const reset = () => { setMessages([greeting()]); setTyping(false); };
  const onlyGreeting = messages.length === 1;

  return (
    <View style={{ flex: 1, backgroundColor: G.bg }}>
      <TopBar title="Asisten Pendakian" back />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 18, paddingBottom: 12 }}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={scrollEnd}
        >
          {/* kepala percakapan */}
          <View style={c.hero}>
            <BotAvatar size={44} />
            <View style={{ flex: 1 }}>
              <Eyebrow s={7} ls={1.2}>ASISTEN AI · MOUNT TRACKER</Eyebrow>
              <T f="serif" s={22} lh={28} c={G.text2} style={{ marginTop: 3 }}>Teman ngobrol di jalur<T f="serif" s={22} c="#8BA56A">.</T></T>
              <View style={[c.demoPill, mode !== 'demo' && { backgroundColor: '#EEF4E2' }]}>
                <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: mode === 'demo' ? G.gold : '#839F5F' }} />
                <T s={8} lh={12} c={mode === 'demo' ? G.gold : '#5C763F'}>
                  {mode === 'ai' ? 'Terhubung ke AI' : mode === 'demo' ? 'Mode demo · AI belum diatur di server' : 'Didukung AI'}
                </T>
              </View>
            </View>
            {!onlyGreeting && (
              <TouchableOpacity onPress={reset} style={c.resetBtn} accessibilityLabel="Mulai percakapan baru">
                <Icon name="trash" size={15} color="#82917B" />
              </TouchableOpacity>
            )}
          </View>

          {messages.map((m) => <Bubble key={m.id} msg={m} onAction={onAction} />)}
          {typing && <TypingDots />}

          {onlyGreeting && !typing && (
            <View style={{ marginTop: 6 }}>
              <T s={9} lh={13.5} c="#93A084" style={{ marginBottom: 8, marginLeft: 38 }}>Coba tanyakan:</T>
              <View style={c.suggestWrap}>
                {SUGGESTIONS.map((q) => (
                  <TouchableOpacity key={q} style={c.suggest} onPress={() => send(q)}>
                    <T s={11} lh={16} c={G.fernDark}>{q}</T>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </ScrollView>

        {/* pertanyaan cepat saat percakapan sudah berjalan */}
        {!onlyGreeting && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingBottom: 8 }} keyboardShouldPersistTaps="handled">
            {SUGGESTIONS.map((q) => (
              <TouchableOpacity key={q} style={c.chip} onPress={() => send(q)} disabled={typing}>
                <T s={10} c={G.fernDark}>{q}</T>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* kolom ketik */}
        <View style={[c.inputBar, { paddingBottom: 8 + insets.bottom }]}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Tulis pertanyaanmu..."
              placeholderTextColor="#A5AF98"
              style={c.input}
              multiline
              maxLength={500}
            />
            <TouchableOpacity onPress={() => send()} disabled={!text.trim() || typing} style={[c.send, (!text.trim() || typing) && { opacity: 0.45 }]} accessibilityLabel="Kirim">
              <Icon name="arrow" size={18} color="#fff" strokeWidth={2} />
            </TouchableOpacity>
          </View>
          <T s={7} lh={10.5} c="#A3AD96" style={{ textAlign: 'center', marginTop: 6 }}>Jawaban asisten bisa keliru. Dalam keadaan darurat, gunakan Sinyal Darurat.</T>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const c = StyleSheet.create({
  fab: { position: 'absolute', right: 18, width: 54, height: 54, borderRadius: 27, backgroundColor: G.primary, alignItems: 'center', justifyContent: 'center', shadowColor: '#0D312A', shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 8, borderWidth: 3, borderColor: 'rgba(255,255,255,0.65)' },
  fabDot: { position: 'absolute', top: 9, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: G.lime, borderWidth: 1.5, borderColor: G.primary },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: G.sage, borderWidth: 1, borderColor: '#E0E7D4', borderRadius: 14, padding: 16, marginBottom: 18 },
  demoPill: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', backgroundColor: '#F7F4E8', borderRadius: 20, paddingVertical: 4, paddingHorizontal: 8, marginTop: 8 },
  resetBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: '#DEE5D5', alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' },
  botAvatar: { backgroundColor: G.fern, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: 12 },
  bubble: { borderRadius: 16, paddingVertical: 10, paddingHorizontal: 13 },
  botBubble: { backgroundColor: G.surface, borderWidth: 1, borderColor: G.border, borderBottomLeftRadius: 4 },
  userBubble: { backgroundColor: G.primary, borderBottomRightRadius: 4 },
  errBubble: { backgroundColor: '#FBF4F1', borderColor: '#E3C4B8' },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: G.fern },
  action: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 10, borderWidth: 1, borderColor: '#C7D5B6', backgroundColor: 'rgba(246,248,239,0.6)', borderRadius: 8, paddingVertical: 8, paddingHorizontal: 10 },
  suggestWrap: { gap: 8, marginLeft: 38 },
  suggest: { alignSelf: 'flex-start', backgroundColor: '#fff', borderWidth: 1, borderColor: '#D3DFC2', borderRadius: 18, paddingVertical: 9, paddingHorizontal: 14 },
  chip: { backgroundColor: '#EEF4E2', borderWidth: 1, borderColor: '#D3DFC2', borderRadius: 16, paddingVertical: 7, paddingHorizontal: 12 },
  inputBar: { paddingHorizontal: 14, paddingTop: 10, backgroundColor: G.topbar, borderTopWidth: 1, borderTopColor: G.borderSoft },
  input: { flex: 1, minHeight: 44, maxHeight: 110, backgroundColor: '#F8FAF4', borderWidth: 1, borderColor: '#DEE5D3', borderRadius: 22, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, fontFamily: F.regular, fontSize: 13, color: G.text },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: G.primary, alignItems: 'center', justifyContent: 'center' },
});