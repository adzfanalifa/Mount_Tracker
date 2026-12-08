import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Modal, Pressable, RefreshControl } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { useNavigation } from '@react-navigation/native';
import { G, F, tc, themed, useTheme } from './theme';
import { useApp } from './store';

// ------------------------------------------------------------------ ikon (sama persis dengan desain)
const P = {
  arrow: [['p', 'M5 12h14m-5-5 5 5-5 5']],
  pin: [['p', 'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z'], ['c', 12, 10, 2]],
  clock: [['c', 12, 12, 9], ['p', 'M12 7v5l3 2']],
  route: [['c', 6, 18, 2], ['c', 18, 6, 2], ['p', 'M6 16V8a3 3 0 0 1 6 0v8a3 3 0 0 0 6 0V8']],
  speed: [['p', 'M4 18a9 9 0 1 1 16 0M12 13l5-5'], ['c', 12, 13, 2]],
  heart: [['p', 'm12 20-8-8C-2 5 7 0 12 7c5-7 14-2 8 5Z']],
  drop: [['p', 'M12 3s-7 8-7 12a7 7 0 0 0 14 0c0-4-7-12-7-12Z']],
  oxygen: [['p', 'M3 12h4l3-7 4 14 3-7h4']],
  fire: [['p', 'M13 2c2 7-5 7-2 12 2-1 3-3 3-5 8 7 5 13-2 13S0 15 7 8c-1 5 1 5 2 6-1-6 4-8 4-12Z']],
  bell: [['p', 'M5 17h14l-2-4V9A5 5 0 0 0 7 9v4Zm5 3h4']],
  leaf: [['p', 'M20 3C8 2 2 8 6 15s15 5 14-12ZM5 20 16 9']],
  mountain: [['p', 'm2 20 8-15 5 9 2-4 5 10ZM7 11l3 2 3-2']],
  wind: [['p', 'M3 8h12a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h5']],
  help: [['c', 12, 12, 9], ['p', 'M9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3m0 3h.01']],
  check: [['p', 'm5 12 4 4L19 6']],
  close: [['p', 'm6 6 12 12M6 18 18 6']],
  pause: [['p', 'M9 5v14M15 5v14']],
  play: [['p', 'M7 5v14l11-7Z']],
  stop: [['p', 'M6 6h12v12H6Z']],
  back: [['p', 'M15 5 8 12l7 7']],
  search: [['c', 11, 11, 7], ['p', 'm20 20-4-4']],
  user: [['c', 12, 8, 4], ['p', 'M4 21a8 8 0 0 1 16 0']],
  phone: [['p', 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2']],
  plus: [['p', 'M12 5v14M5 12h14']],
  star: [['p', 'm12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9Z']],
  trash: [['p', 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3']],
  history: [['p', 'M3 12a9 9 0 1 0 3-6.7L3 8'], ['p', 'M3 3v5h5M12 7v5l3 2']],
  book: [['p', 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2Z'], ['p', 'M4 19V5']],
  pulse: [['p', 'M3 12h4l3-7 4 14 3-7h4']],
  flask: [['p', 'M9 3h6M10 3v6L4 19a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2l-6-10V3']],
  cloud: [['p', 'M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19 10a4 4 0 0 1 0 8Z']],
  logout: [['p', 'M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10']],
  edit: [['p', 'M4 20h4L19 9l-4-4L4 16Z']],
  calendar: [['p', 'M4 6h16v14H4ZM4 10h16M8 3v4M16 3v4']],
  chevronDown: [['p', 'm6 9 6 6 6-6']],
  chevronRight: [['p', 'm9 6 6 6-6 6']],
  lock: [['p', 'M6 11h12v9H6ZM8 11V8a4 4 0 0 1 8 0v3']],
  sos: [['c', 12, 12, 9], ['p', 'M12 7v6m0 4h.01']],
  download: [['p', 'M12 4v12m-5-5 5 5 5-5M5 20h14']],
  sun: [['c', 12, 12, 4], ['p', 'M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4']],
  moon: [['p', 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z']],
  phoneDevice: [['p', 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm3 17h2']],
};

export function Icon({ name, size = 20, color = G.text, strokeWidth = 1.6 }) {
  const parts = P[name] || P.mountain;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      {parts.map((x, i) => (x[0] === 'p' ? <Path key={i} d={x[1]} /> : <Circle key={i} cx={x[1]} cy={x[2]} r={x[3]} />))}
    </Svg>
  );
}

// ------------------------------------------------------------------ teks
export const T = ({ f = 'regular', s = 13, c = G.text, lh, ls, style, ...rest }) => (
  <Text {...rest} style={[{ fontFamily: F[f], fontSize: s, color: c }, lh != null && { lineHeight: lh }, ls != null && { letterSpacing: ls }, style]} />
);
export const Eyebrow = ({ children, style, s = 8, ls = 1.4 }) => (
  <T f="semi" s={s} lh={s * 1.5} ls={ls} c={G.eyebrow} style={style}>{children}</T>
);

// Tombol ganti tema terang/gelap (ikon matahari/bulan di pojok kanan atas).
export function ThemeToggle({ size = 19, color }) {
  const { scheme, toggle } = useTheme();
  return (
    <TouchableOpacity onPress={toggle} hitSlop={10} accessibilityLabel="Ganti tema terang/gelap" style={{ width: 22, height: 22, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={scheme === 'dark' ? 'sun' : 'moon'} size={size} color={color || G.text} />
    </TouchableOpacity>
  );
}

export const initials = (name) => String(name || 'P').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

// ------------------------------------------------------------------ top bar (breadcrumb)
export function TopBar({ title = 'Ringkasan', back = false, onBell }) {
  const nav = useNavigation();
  const { user } = useApp();
  const name = user ? user.name : 'Pendaki';
  return (
    <View style={u.topbar}>
      <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
        {back && nav.canGoBack() && (
          <TouchableOpacity onPress={() => nav.goBack()} hitSlop={10} style={{ marginRight: 10 }}>
            <Icon name="back" size={18} color={G.text} />
          </TouchableOpacity>
        )}
        <T s={11} lh={16.5} c={G.mute2}>Eksplorasi</T>
        <T s={11} lh={16.5} c={tc('#C4CBBD')} style={{ paddingHorizontal: 16 }}>/</T>
        <T s={11} lh={16.5} numberOfLines={1} style={{ flexShrink: 1 }}>{title}</T>
      </View>
      {onBell && (
        <TouchableOpacity onPress={onBell} hitSlop={10} style={{ width: 20, height: 20, marginRight: 22 }} accessibilityLabel="Notifikasi">
          <Icon name="bell" size={20} />
          <View style={u.bellDot} />
        </TouchableOpacity>
      )}
      <View style={{ marginRight: 16 }}><ThemeToggle /></View>
      <TouchableOpacity onPress={() => nav.navigate('Profile')} style={u.avatar} accessibilityLabel="Profil">
        <T f="semi" s={10} c={G.avatarText}>{initials(name)}</T>
      </TouchableOpacity>
    </View>
  );
}

// Halaman standar: top bar + isi dengan padding sama seperti <main> di desain.
export function Screen({ title, back, onBell, children, scrollRef, contentStyle, onRefresh, refreshing = false }) {
  return (
    <View style={{ flex: 1, backgroundColor: G.bg }}>
      <TopBar title={title} back={back} onBell={onBell} />
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={G.fern} colors={[G.fern]} /> : undefined}
        contentContainerStyle={[{ paddingTop: 29, paddingHorizontal: 18, paddingBottom: 40 }, contentStyle]}
      >
        {children}
      </ScrollView>
    </View>
  );
}

// Judul ala planner ("Kalkulator Starterpack.")
export function PlannerTitle({ eyebrow, title, sub, badge }) {
  return (
    <View>
      <Eyebrow s={6} ls={1.1}>{eyebrow}</Eyebrow>
      <T f="serif" s={31} lh={34.1} ls={-0.5} c={G.text2} style={{ marginTop: 9, marginBottom: 10 }}>
        {title}<T f="serif" s={31} c={tc('#8BA56A')}>.</T>
      </T>
      {sub ? <T s={10} lh={18} c={tc('#8C9980')}>{sub}</T> : null}
      {badge ? <View style={u.badge}><T s={9} lh={13.5} c={tc('#7E9367')}>{badge}</T></View> : null}
    </View>
  );
}

export const Card = ({ style, children }) => <View style={[u.card, style]}>{children}</View>;

// Dialog ala desain (kartu di tengah layar, tombol tutup bulat).
export function Sheet({ visible, onClose, children, scroll = true }) {
  const Body = scroll ? ScrollView : View;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={u.backdrop} onPress={onClose} />
      <View style={u.dialogWrap} pointerEvents="box-none">
        <View style={u.dialog}>
          <Body contentContainerStyle={{ paddingVertical: 25, paddingHorizontal: 24 }} style={!scroll && { paddingVertical: 25, paddingHorizontal: 24 }}>
            {children}
          </Body>
          <TouchableOpacity onPress={onClose} style={u.close} accessibilityLabel="Tutup"><Icon name="close" size={20} color={tc('#82917B')} /></TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

// Tombol garis ala "Jeda Pendakian"
export const OutlineButton = ({ icon, trailing, label, onPress, color = G.fernDark, border = tc('#C7D5B6'), bg = tc('rgba(246,248,239,0.5)'), style }) => (
  <TouchableOpacity onPress={onPress} style={[u.outline, { borderColor: border, backgroundColor: bg }, style]}>
    {icon ? <Icon name={icon} size={16} color={color} /> : null}
    <T s={11} lh={16.5} c={color}>{label}</T>
    {trailing ? <Icon name={trailing} size={16} color={color} /> : null}
  </TouchableOpacity>
);
export const SolidButton = ({ label, onPress, bg = G.primary, style, icon }) => (
  <TouchableOpacity onPress={onPress} style={[u.solid, { backgroundColor: bg }, style]}>
    <T f="medium" s={13} c={tc('#fff')}>{label}</T>
    {icon ? <Icon name={icon} size={16} color={tc('#fff')} /> : null}
  </TouchableOpacity>
);

export const u = themed(() => ({
  topbar: { height: 65 + 44, paddingTop: 44, paddingHorizontal: 20, backgroundColor: G.topbar, borderBottomWidth: 1, borderBottomColor: G.borderSoft, flexDirection: 'row', alignItems: 'center' },
  bellDot: { position: 'absolute', top: -1, right: -1, width: 7, height: 7, borderRadius: 4, backgroundColor: tc('#9BAA7C'), borderWidth: 1, borderColor: tc('#fff') },
  avatar: { width: 33, height: 33, borderRadius: 17, backgroundColor: G.mint, borderWidth: 3, borderColor: tc('rgba(255,255,255,0.19)'), alignItems: 'center', justifyContent: 'center' },
  badge: { alignSelf: 'flex-start', marginTop: 14, backgroundColor: tc('#EEF3E5'), borderWidth: 1, borderColor: tc('#DCE5CE'), borderRadius: 20, paddingVertical: 10, paddingHorizontal: 12 },
  card: { backgroundColor: G.surface, borderWidth: 1, borderColor: G.border, borderRadius: 14 },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: tc('rgba(16,38,30,0.35)') },
  dialogWrap: { flex: 1, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 40 },
  dialog: { maxHeight: '100%', backgroundColor: tc('#FCFDF9'), borderRadius: 17, borderWidth: 1, borderColor: tc('#E0E7DC'), shadowColor: tc('#0D312A'), shadowOpacity: 0.21, shadowRadius: 50, shadowOffset: { width: 0, height: 25 }, elevation: 12 },
  close: { position: 'absolute', right: 9, top: 9, zIndex: 2, width: 32, height: 32, borderRadius: 16, backgroundColor: tc('#fff'), borderWidth: 1, borderColor: tc('#DEE5D5'), alignItems: 'center', justifyContent: 'center', shadowColor: tc('#1B3A20'), shadowOpacity: 0.06, shadowRadius: 3, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  outline: { height: 42.5, borderWidth: 1, borderRadius: 7, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  solid: { height: 45.5, borderRadius: 7, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
}));