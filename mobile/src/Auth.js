import React, { useEffect, useState } from 'react';
import { View, Text, Image, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { useTheme, makeStyles, G, F, tc } from './theme';
import { useApp } from './store';
import { GOOGLE } from './config';
import { ThemeToggle, Icon } from './ui';
import { validateLogin, validateRegister, validateForgot, validateReset } from './validation';

const LOGO = require('../assets/design/logo.png');

WebBrowser.maybeCompleteAuthSession();

// fields: [placeholder, secure, key, keyboardType?]. validate(values) -> pesan error | null.
// onPress(values) boleh async; error yang dilempar ditampilkan di kotak merah.
function AuthScreen({ title, fields, cta, onPress, validate, children, bottom, initial, note }) {
  const { colors } = useTheme();
  const s = useS();
  const [vals, setVals] = useState(initial || {});
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    const e = validate ? validate(vals) : null;
    setErr(e);
    if (e) return;
    setBusy(true);
    try { await onPress(vals); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <ScrollView style={{ backgroundColor: colors.auth }} contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
      <View style={s.themeBtn}><ThemeToggle /></View>
      <View style={s.brand}>
        <View style={s.logo}><Image source={LOGO} style={s.logoImg} /></View>
        <View>
          <Text style={s.brandName}>Mount Tracker</Text>
          <Text style={s.brandSub}>YOUR SUMMIT COMPANION</Text>
        </View>
      </View>
      <Text style={s.eyebrow}>SETIAP LANGKAH, LEBIH DEKAT</Text>
      <Text style={s.title}>{title}</Text>
      {note ? <Text style={s.note}>{note}</Text> : null}
      <View style={s.card}>
        {fields.map(([ph, secure, key, kb]) => (
          <View key={key} style={{ marginBottom: 14 }}>
            <Text style={s.label}>{ph}</Text>
            <TextInput placeholder={ph} placeholderTextColor={colors.placeholder} secureTextEntry={!!secure} style={s.input} autoCapitalize="none"
              keyboardType={kb || 'default'} editable={!busy}
              value={vals[key] || ''} onChangeText={(v) => { setVals((o) => ({ ...o, [key]: v })); if (err) setErr(null); }} />
          </View>
        ))}
        {err ? <View style={s.errBox}><Icon name="help" size={14} color={G.danger} /><Text style={s.err}>{err}</Text></View> : null}
        {children}
        <TouchableOpacity style={[s.btn, busy && { opacity: 0.6 }]} onPress={submit} disabled={busy}>
          {busy ? <ActivityIndicator color={colors.btnLightText} /> : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={s.btnT}>{cta}</Text><Icon name="arrow" size={16} color={tc('#fff')} />
            </View>
          )}
        </TouchableOpacity>
      </View>
      {bottom}
      <View style={s.footer}>
        <Icon name="leaf" size={13} color={G.mute3} />
        <Text style={s.footerT}>Take nothing but memories. Leave nothing but footprints.</Text>
      </View>
    </ScrollView>
  );
}
const Link = ({ t, onPress, style }) => { const s = useS(); return <TouchableOpacity onPress={onPress}><Text style={[s.link, style]}>{t}</Text></TouchableOpacity>; };

// ------------------------------------------------------------ Login Google
const googleReady = !!(GOOGLE.webClientId || GOOGLE.androidClientId || GOOGLE.iosClientId);

function GoogleButtonReal({ onDone }) {
  const s = useS();
  const { loginGoogle } = useApp();
  const [busy, setBusy] = useState(false);
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    webClientId: GOOGLE.webClientId || undefined,
    androidClientId: GOOGLE.androidClientId || undefined,
    iosClientId: GOOGLE.iosClientId || undefined,
  });
  useEffect(() => {
    if (!response) return;
    if (response.type !== 'success') { if (response.type === 'error') Alert.alert('Login Google gagal', (response.error && response.error.message) || 'Coba lagi'); return; }
    const idToken = response.params && response.params.id_token;
    if (!idToken) { Alert.alert('Login Google gagal', 'Token Google tidak diterima'); return; }
    setBusy(true);
    loginGoogle(idToken).then(onDone).catch((e) => Alert.alert('Login Google gagal', e.message)).finally(() => setBusy(false));
  }, [response]);
  return (
    <TouchableOpacity style={[s.gBtn, (!request || busy) && { opacity: 0.6 }]} disabled={!request || busy} onPress={() => promptAsync()}>
      <Ionicons name="logo-google" size={18} color={s.gText.color} />
      <Text style={s.gText}>{busy ? 'Memproses...' : 'Masuk dengan Google'}</Text>
    </TouchableOpacity>
  );
}

function GoogleButton({ onDone }) {
  const s = useS();
  if (googleReady) return <GoogleButtonReal onDone={onDone} />;
  return (
    <TouchableOpacity style={s.gBtn} onPress={() => Alert.alert('Login Google belum dikonfigurasi',
      'Isi EXPO_PUBLIC_GOOGLE_*_CLIENT_ID di mobile/.env dan GOOGLE_CLIENT_IDS di .env backend. Langkahnya ada di README.')}>
      <Ionicons name="logo-google" size={18} color={s.gText.color} />
      <Text style={s.gText}>Masuk dengan Google</Text>
    </TouchableOpacity>
  );
}

// ------------------------------------------------------------ alamat server (untuk HP)
function ServerBox() {
  const { colors } = useTheme();
  const s = useS();
  const { apiUrl, setApiUrl, testServer, loadMountains } = useApp();
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState(apiUrl);
  const [busy, setBusy] = useState(false);
  useEffect(() => setUrl(apiUrl), [apiUrl]);
  const save = async () => {
    setBusy(true);
    try {
      await setApiUrl(url);
      const st = await testServer();
      loadMountains().catch(() => {});
      Alert.alert('Terhubung', `${st.app || 'Server'}: database ${st.database}`);
      setOpen(false);
    } catch (e) {
      Alert.alert('Server belum terhubung', e.message);
    } finally { setBusy(false); }
  };
  return (
    <View style={{ width: '100%', marginTop: 24, alignItems: 'center' }}>
      <TouchableOpacity onPress={() => setOpen(!open)}><Text style={s.server}>Server: {apiUrl} <Ionicons name={open ? 'chevron-up' : 'settings-outline'} size={11} color={colors.mute} /></Text></TouchableOpacity>
      {open && (
        <View style={{ width: '100%', marginTop: 8 }}>
          <TextInput value={url} onChangeText={setUrl} autoCapitalize="none" keyboardType="url" style={s.input} placeholder="http://192.168.1.5:8000" placeholderTextColor={colors.placeholder} />
          <TouchableOpacity style={[s.btn, { marginTop: 0 }]} onPress={save} disabled={busy}><Text style={s.btnT}>{busy ? 'Mengecek...' : 'Simpan & Tes Koneksi'}</Text></TouchableOpacity>
        </View>
      )}
    </View>
  );
}

// ------------------------------------------------------------ layar
export const Login = ({ navigation: n }) => {
  const { login } = useApp();
  const s = useS();
  const go = () => n.reset({ index: 0, routes: [{ name: 'Main' }] });
  return (
    <AuthScreen title="Masuk" cta="Masuk" fields={[['Email/Username', false, 'identity', 'email-address'], ['Password', true, 'password']]}
      validate={validateLogin} onPress={async (v) => { await login(v); go(); }}
      bottom={<View style={{ width: '100%', alignItems: 'center' }}>
        <Text style={s.or}>atau</Text>
        <GoogleButton onDone={go} />
        <TouchableOpacity style={s.outline} onPress={() => n.navigate('Register')}>
          <Text style={s.outlineT}>Buat Akun Baru</Text><Icon name="arrow" size={16} color={G.fernDark} />
        </TouchableOpacity>
        <ServerBox />
      </View>}>
      <Link t="Lupa password?" onPress={() => n.navigate('Forgot')} />
    </AuthScreen>
  );
};

export const Register = ({ navigation: n }) => {
  const { register } = useApp();
  return (
    <AuthScreen title="Buat akun" cta="Daftar" validate={validateRegister}
      onPress={async (v) => { await register(v); n.reset({ index: 0, routes: [{ name: 'Main' }] }); }}
      fields={[['Username', false, 'username'], ['Email', false, 'email', 'email-address'], ['Password', true, 'password'], ['Ulangi password', true, 'confirmPassword']]}
      bottom={<Link t="Sudah punya akun? Masuk" onPress={() => n.navigate('Login')} style={{ alignSelf: 'center', marginTop: 14 }} />} />
  );
};

export const Forgot = ({ navigation: n }) => {
  const { forgot } = useApp();
  return (
    <AuthScreen title="Atur ulang password" cta="Kirim Kode" note="Masukkan username dan email akunmu. Kode reset 6 digit akan dikirim ke email."
      fields={[['Username', false, 'username'], ['Email', false, 'email', 'email-address']]}
      validate={validateForgot}
      onPress={async (v) => {
        const d = await forgot(v);
        n.navigate('Reset', { email: v.email.trim(), debugCode: d && d.debugCode });
      }} />
  );
};

export const Reset = ({ navigation: n, route }) => {
  const { reset } = useApp();
  const email = (route.params && route.params.email) || '';
  const debugCode = route.params && route.params.debugCode;
  return (
    <AuthScreen title="Password baru" cta="Simpan"
      note={`Cek email ${email} lalu masukkan kodenya.${debugCode ? `\n(Mode debug server) Kode: ${debugCode}` : ''}`}
      fields={[['Kode 6 digit', false, 'code', 'number-pad'], ['Password baru', true, 'password'], ['Ulangi password', true, 'confirmPassword']]}
      validate={(v) => (!/^\d{6}$/.test(String(v.code || '').trim()) ? 'Kode reset harus 6 digit angka' : validateReset(v))}
      onPress={async (v) => {
        await reset({ email, code: String(v.code).trim(), newPassword: v.password, confirmPassword: v.confirmPassword });
        Alert.alert('Berhasil', 'Password sudah diganti. Silakan login.', [{ text: 'OK', onPress: () => n.popToTop() }]);
      }} />
  );
};

const useS = makeStyles((c) => ({
  wrap: { flexGrow: 1, paddingHorizontal: 18, paddingTop: 70, paddingBottom: 40 },
  themeBtn: { position: 'absolute', top: 48, right: 24 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  logo: { width: 39, height: 43, borderRadius: 11, backgroundColor: tc('#CFDFBB'), overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  logoImg: { width: 42, height: 42, resizeMode: 'contain' },
  brandName: { fontFamily: F.serifBold, fontSize: 24, color: G.text },
  brandSub: { fontFamily: F.medium, fontSize: 7, letterSpacing: 1.5, color: tc('#8CA587'), marginTop: 3 },
  eyebrow: { fontFamily: F.semi, fontSize: 8, letterSpacing: 1.4, color: G.eyebrow, marginTop: 44 },
  title: { fontFamily: F.serif, fontSize: 32, lineHeight: 36, letterSpacing: -1, color: G.text, marginTop: 10 },
  note: { fontFamily: F.regular, color: c.textSoft, fontSize: 11, lineHeight: 18, marginTop: 8 },
  card: { marginTop: 24, backgroundColor: G.surface, borderWidth: 1, borderColor: G.border, borderRadius: 14, padding: 18 },
  label: { fontFamily: F.regular, fontSize: 9, lineHeight: 13.5, color: tc('#829274'), marginBottom: 7 },
  input: { width: '100%', height: 45.5, backgroundColor: c.field, borderWidth: 1, borderColor: tc('#DEE5D3'), borderRadius: 6, paddingHorizontal: 12, fontFamily: F.regular, fontSize: 13, color: c.text },
  errBox: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: c.errorBg, borderRadius: 6, padding: 10, marginBottom: 12 },
  err: { flex: 1, fontFamily: F.regular, color: c.errorText, fontSize: 10, lineHeight: 15 },
  link: { fontFamily: F.regular, color: G.fernDark, textDecorationLine: 'underline', alignSelf: 'flex-start', marginBottom: 14, fontSize: 10 },
  btn: { width: '100%', backgroundColor: c.btnLight, borderRadius: 7, height: 45.5, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  btnT: { fontFamily: F.medium, fontSize: 13, color: c.btnLightText },
  outline: { width: '100%', height: 42.5, borderWidth: 1, borderColor: tc('#C7D5B6'), backgroundColor: tc('rgba(246,248,239,0.5)'), borderRadius: 7, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 16 },
  outlineT: { fontFamily: F.regular, fontSize: 11, color: G.fernDark },
  or: { fontFamily: F.regular, color: c.textSoft, fontSize: 10, marginTop: 16, alignSelf: 'center' },
  gBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%', height: 42.5, backgroundColor: tc('#fff'), borderWidth: 1, borderColor: G.border, borderRadius: 7, marginTop: 10 },
  gText: { fontFamily: F.medium, fontSize: 12, color: G.text },
  server: { fontFamily: F.regular, color: c.mute, fontSize: 10 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, marginTop: 32 },
  footerT: { fontFamily: F.regular, fontSize: 7, lineHeight: 11.2, color: G.mute3 },
}));