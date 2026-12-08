import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';
import { storage } from './storage';

// Palet "Forest Green" dari desain Figma (Redesign Forest Green Mountain Tracker).
// Nilai diambil dari CSS desain pada lebar layar HP (390 px). Ini palet MODE TERANG.
const BASE = {
  bg: '#F5F7F2', // latar halaman
  surface: '#FFFFFF', // kartu putih
  topbar: '#FBFCF9',
  text: '#263E31', // teks utama
  text2: '#314A38', // teks di panel/dialog
  pine: '#183E2E', // bottom nav / sidebar
  pineBtn: '#234D31', // tombol solid
  primary: '#315C40', // tombol utama (Hubungi 112)
  fern: '#718E51', // progress / aksen hijau
  fernDark: '#5A7440',
  fernSoft: '#78945E', // teks miring "lebih dekat."
  sage: '#EAF0E0', // kartu progres
  sageSoft: '#F0F4E9', // kotak ikon
  sageLine: '#D5DFC6',
  mint: '#E2E8D6', // avatar
  avatarText: '#4D6741',
  border: '#E1E7DA',
  borderSoft: '#E4E9DF',
  eyebrow: '#829471',
  mute: '#8A9581',
  mute2: '#949E8D',
  mute3: '#A3AD96',
  gold: '#AD965D',
  clay: '#9D8263',
  clayBorder: '#D1C4AE',
  heart: '#B48D7C',
  sky: '#5A85AC',
  lime: '#C5DF99',
  limeText: '#D7E7BA',
  navText: '#B6C9B5',
  navActive: '#D7E6BD',
  navLine: '#BCD291',
  danger: '#B3563F',
  white: '#FFFFFF',
};

// ------------------------------------------------------------------ mode gelap
// Mode gelap dibuat otomatis dari palet terang: kecerahan warna dibalik (terang <-> gelap)
// dengan rona hijau yang sama, sehingga semua layar redesign ikut berubah tanpa menggambar ulang.
// Warna yang memang sudah gelap di desain (bar navigasi hijau tua & teks di atasnya) tidak diubah.
const FIXED = new Set(['pine', 'pineBtn', 'navText', 'navActive', 'navLine', 'lime', 'limeText']);

let active = 'light'; // dibaca oleh tc() / G / themed(); diatur ThemeProvider
export const activeScheme = () => active;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h / 6, s, l];
}
function hslToRgb(h, s, l) {
  if (s === 0) return [l, l, l].map((v) => Math.round(v * 255));
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [f(h + 1 / 3), f(h), f(h - 1 / 3)].map((v) => Math.round(v * 255));
}
const hex2 = (n) => n.toString(16).padStart(2, '0');

// Kecerahan baru di mode gelap. Putih murni (= kartu) sedikit lebih terang dari latar.
function darkRgb(r, g, b) {
  const [h, s, l] = rgbToHsl(r, g, b);
  const l2 = l >= 0.985 ? 0.15 : 0.06 + (0.985 - l) * 0.954;
  const s2 = s * (l2 < 0.3 ? 0.55 : 0.85);
  return hslToRgb(h, clamp01(s2), clamp01(l2));
}

const cache = new Map();
export function darkColor(color) {
  if (typeof color !== 'string') return color;
  if (cache.has(color)) return cache.get(color);
  let out = color;
  const hx = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(color);
  const rg = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(color);
  if (hx) {
    let v = hx[1];
    if (v.length === 3) v = v.split('').map((ch) => ch + ch).join('');
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16));
    const [r2, g2, b2] = darkRgb(r, g, b);
    out = `#${hex2(r2)}${hex2(g2)}${hex2(b2)}${v.length === 8 ? v.slice(6) : ''}`;
  } else if (rg) {
    const [r, g, b] = [1, 2, 3].map((i) => Number(rg[i]));
    const a = rg[4] == null ? 1 : Number(rg[4]);
    // Bayangan/overlay gelap tetap gelap; warna terang transparan ikut digelapkan.
    if (rgbToHsl(r, g, b)[2] >= 0.25) {
      const [r2, g2, b2] = darkRgb(r, g, b);
      out = `rgba(${r2},${g2},${b2},${a})`;
    }
  }
  cache.set(color, out);
  return out;
}

// tc('#hex') -> warna sesuai tema aktif (mode terang = warna asli desain).
export const tc = (color) => (active === 'dark' ? darkColor(color) : color);

// G: palet aktif. Dibaca saat render, jadi otomatis ikut tema.
export const G = new Proxy(BASE, {
  get: (t, k) => (typeof k === 'string' && k in t && !FIXED.has(k) ? tc(t[k]) : t[k]),
});

// Nama font (dimuat di App.js dari @expo-google-fonts). Di Android, jangan pakai fontWeight
// bersama fontFamily kustom: ketebalan dipilih lewat nama font.
export const F = {
  regular: 'DMSans_400Regular',
  medium: 'DMSans_500Medium',
  semi: 'DMSans_600SemiBold',
  bold: 'DMSans_700Bold',
  serif: 'Neuton_400Regular',
  serifItalic: 'Neuton_400Regular_Italic',
  serifBold: 'Neuton_700Bold',
};

// Kunci lama dipertahankan agar layar lain tetap jalan.
const C_BASE = {
  bg: BASE.bg, auth: BASE.bg, card: BASE.surface, field: '#F8FAF4', accent: BASE.fern, text: BASE.text,
  mute: BASE.mute, ok: '#6E9B4F', warn: BASE.gold, red: BASE.danger, border: BASE.border,
};
const COLORS_BASE = {
  ...C_BASE,
  card: BASE.border, textSoft: BASE.mute, mute: BASE.mute2, onAccent: '#FFFFFF', placeholder: '#B3BCA8',
  errorText: BASE.danger, errorBg: '#F8ECE7', btnLight: BASE.primary, btnLightText: '#FFFFFF',
  social: '#FFFFFF', socialIcon: BASE.text, mapBg: '#E3EAD6',
};
const live = (base) => new Proxy(base, { get: (t, k) => (typeof k === 'string' && k in t ? tc(t[k]) : t[k]) });
export const C = live(C_BASE);
export const colors = live(COLORS_BASE);

// Salinan statis per tema (untuk kode yang membaca PALETTES langsung).
const snapshot = (base, dark) => Object.fromEntries(Object.entries(base).map(([k, v]) => [k, dark ? darkColor(v) : v]));
export const PALETTES = {
  light: { ...snapshot(COLORS_BASE, false), scheme: 'light' },
  dark: { ...snapshot(COLORS_BASE, true), scheme: 'dark' },
};

// ------------------------------------------------------------------ provider
const MODE_KEY = 'mt.themeMode';
export const THEME_MODES = ['system', 'light', 'dark'];

const ThemeCtx = createContext({ colors, scheme: 'light', mode: 'system', setMode: () => {}, toggle: () => {} });

// Default mengikuti pengaturan HP; bisa diganti manual (ikon matahari/bulan, atau Profil > Tampilan).
export function ThemeProvider({ children }) {
  const system = useColorScheme();
  const [mode, setModeState] = useState('system');
  useEffect(() => {
    storage.get(MODE_KEY).then((v) => { if (THEME_MODES.includes(v)) setModeState(v); });
  }, []);
  const setMode = useCallback((m) => {
    if (!THEME_MODES.includes(m)) return;
    setModeState(m);
    storage.set(MODE_KEY, m);
  }, []);
  const scheme = mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode;
  active = scheme; // diset sebelum anak-anaknya dirender
  const toggle = useCallback(() => setMode(scheme === 'dark' ? 'light' : 'dark'), [scheme, setMode]);
  const value = useMemo(() => ({ colors, scheme, mode, setMode, toggle }), [scheme, mode, setMode, toggle]);
  return React.createElement(ThemeCtx.Provider, { value }, children);
}
export const useTheme = () => useContext(ThemeCtx);

// Stylesheet yang ikut tema: themed(() => ({...})) dibuat ulang per tema lalu di-cache.
export function themed(factory) {
  const sheets = {};
  const get = () => sheets[active] || (sheets[active] = StyleSheet.create(factory()));
  return new Proxy({}, { get: (_, k) => get()[k], has: (_, k) => k in get(), ownKeys: () => Reflect.ownKeys(get()), getOwnPropertyDescriptor: (_, k) => Object.getOwnPropertyDescriptor(get(), k) });
}

// makeStyles((c) => ({...})) -> hook yang mengembalikan StyleSheet sesuai tema aktif.
export function makeStyles(fn) {
  const sheets = {};
  return function useStyles() {
    const { scheme } = useTheme();
    return sheets[scheme] || (sheets[scheme] = StyleSheet.create(fn(colors)));
  };
}
