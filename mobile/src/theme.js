import React, { createContext, useContext, useMemo } from 'react';
import { StyleSheet } from 'react-native';

// Palet "Forest Green" dari desain Figma (Redesign Forest Green Mountain Tracker).
// Nilai diambil dari CSS desain pada lebar layar HP (390 px).

export const G = {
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

// Kunci lama dipertahankan agar layar lain tetap jalan, sekarang memakai palet terang.
export const C = {
  bg: G.bg,
  auth: G.bg,
  card: G.surface,
  field: '#F8FAF4',
  accent: G.fern,
  text: G.text,
  mute: G.mute,
  ok: '#6E9B4F',
  warn: G.gold,
  red: G.danger,
  border: G.border,
};
// ------------------------------------------------------------------ tema untuk App/Auth/TrailMap
// Desain Forest Green hanya punya mode terang, jadi scheme selalu 'light'.

export const colors = {
  ...C,
  bg: G.bg,
  auth: G.bg,
  card: G.border,
  text: G.text,
  textSoft: G.mute,
  mute: G.mute2,
  accent: G.fern,
  onAccent: '#FFFFFF',
  placeholder: '#B3BCA8',
  field: '#F8FAF4',
  errorText: G.danger,
  errorBg: '#F8ECE7',
  btnLight: G.primary,
  btnLightText: '#FFFFFF',
  social: '#FFFFFF',
  socialIcon: G.text,
  ok: '#6E9B4F',
  red: G.danger,
  warn: G.gold,
  mapBg: '#E3EAD6',
};

// Desain hanya punya mode terang; 'dark' disamakan supaya kode lama yang membaca PALETTES tetap jalan.
export const PALETTES = { light: colors, dark: colors };

const ThemeCtx = createContext({ colors, scheme: 'light', toggle: () => {} });
export function ThemeProvider({ children }) {
  const value = useMemo(() => ({ colors, scheme: 'light', toggle: () => {} }), []);
  return React.createElement(ThemeCtx.Provider, { value }, children);
}
export const useTheme = () => useContext(ThemeCtx);
// makeStyles((c) => ({...})) -> hook yang mengembalikan StyleSheet.
export function makeStyles(fn) {
  const sheet = StyleSheet.create(fn(colors));
  return () => sheet;
}