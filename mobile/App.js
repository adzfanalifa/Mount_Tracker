import './src/webAlert';
import React, { useEffect, useRef } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, ActivityIndicator, StatusBar, Alert } from 'react-native';
import { NavigationContainer, DarkTheme, DefaultTheme, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets, SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import * as DM from '@expo-google-fonts/dm-sans';
import * as NT from '@expo-google-fonts/neuton';
import { ThemeProvider, useTheme, G, F } from './src/theme';
import { Login, Register, Forgot, Reset } from './src/Auth';
import { Home, Maps, Health, Starterpack, Mount } from './src/Screens';
import { AppProvider, useApp } from './src/store';
import { PlanHike, Contacts, Emergency, SystemStatus } from './src/Extra';
import { History, HistoryDetail, Profile } from './src/HistoryProfile';
import { Guide, TestStatus, DataUpdate } from './src/More';
import { Chatbot, ChatFab } from './src/Chatbot';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const navRef = createNavigationContainerRef();
// Font desain: DM Sans + Neuton. Jika satu ketebalan tidak ada di versi paket, pakai yang terdekat.
const pick = (...xs) => xs.find(Boolean);
const FONTS = Object.fromEntries(Object.entries({
  DMSans_400Regular: DM.DMSans_400Regular,
  DMSans_500Medium: pick(DM.DMSans_500Medium, DM.DMSans_400Regular),
  DMSans_600SemiBold: pick(DM.DMSans_600SemiBold, DM.DMSans_500Medium, DM.DMSans_700Bold),
  DMSans_700Bold: pick(DM.DMSans_700Bold, DM.DMSans_500Medium),
  Neuton_400Regular: NT.Neuton_400Regular,
  Neuton_400Regular_Italic: pick(NT.Neuton_400Regular_Italic, NT.Neuton_400Regular),
  Neuton_700Bold: pick(NT.Neuton_700Bold, NT.Neuton_400Regular),
}).filter(([, v]) => v != null));

// Menu bawah sesuai desain (sidebar desktop berubah jadi tab bar di HP).
const NAV = {
  Home: ['Ringkasan', require('./assets/design/nav-home.png')],
  Maps: ['Peta Jalur', require('./assets/design/nav-route.png')],
  Health: ['Monitor Kesehatan', require('./assets/design/nav-health.png')],
  Starterpack: ['Kalkulator Starterpack', require('./assets/design/nav-pack.png')],
  Mount: ['Direktori Gunung', require('./assets/design/nav-directory.png')],
};

function ForestTabBar({ state, navigation }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[tb.bar, { height: 69 + insets.bottom, paddingBottom: insets.bottom }]}>
      {state.routes.map((route, i) => {
        const on = state.index === i;
        const [label, icon] = NAV[route.name];
        return (
          <TouchableOpacity
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={label}
            style={[tb.item, on && tb.itemOn]}
            onPress={() => {
              const e = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!on && !e.defaultPrevented) navigation.navigate(route.name);
            }}
          >
            <Image source={icon} style={[tb.icon, { tintColor: on ? G.navActive : G.navText, opacity: on ? 1 : 0.85 }]} />
            <Text numberOfLines={1} style={[tb.label, on ? { color: G.navActive, fontFamily: F.semi } : { color: G.navText, fontFamily: F.regular }]}>{label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function Tabs({ navigation }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1 }}>
      <Tab.Navigator tabBar={(p) => <ForestTabBar {...p} />} screenOptions={{ headerShown: false }}>
        <Tab.Screen name="Home" component={Home} />
        <Tab.Screen name="Maps" component={Maps} />
        <Tab.Screen name="Health" component={Health} />
        <Tab.Screen name="Starterpack" component={Starterpack} />
        <Tab.Screen name="Mount" component={Mount} />
      </Tab.Navigator>
      {/* tombol Asisten Pendakian (chat bot AI) di atas menu bawah */}
      <ChatFab bottom={69 + insets.bottom + 16} onPress={() => navigation.navigate('Chatbot')} />
    </View>
  );
}

function Root() {
  const { colors, scheme } = useTheme();
  const { booting, user, sessionExpired, clearSessionExpired } = useApp();
  const shown = useRef(false);

  // Token kedaluwarsa (401) -> kembali ke Login.
  useEffect(() => {
    if (!sessionExpired || !navRef.isReady()) return;
    clearSessionExpired();
    navRef.reset({ index: 0, routes: [{ name: 'Login' }] });
    if (!shown.current) { shown.current = true; Alert.alert('Sesi berakhir', 'Silakan login ulang.', [{ text: 'OK', onPress: () => { shown.current = false; } }]); }
  }, [sessionExpired]);

  if (booting) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.auth, alignItems: 'center', justifyContent: 'center' }}>
        <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const navTheme = { ...base, colors: { ...base.colors, background: colors.bg, card: colors.bg, text: colors.text, border: colors.card, primary: colors.accent } };
  const hdr = (title) => ({
    headerShown: true, title, headerStyle: { backgroundColor: G.topbar }, headerTintColor: G.text, headerShadowVisible: false,
    headerTitleStyle: { fontFamily: F.serif, fontSize: 22, color: G.text },
  });

  return (
    <NavigationContainer ref={navRef} theme={navTheme}>
      <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} backgroundColor={colors.bg} />
      <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: G.bg } }} initialRouteName={user ? 'Main' : 'Login'}>
        <Stack.Screen name="Login" component={Login} />
        <Stack.Screen name="Register" component={Register} />
        <Stack.Screen name="Forgot" component={Forgot} />
        <Stack.Screen name="Reset" component={Reset} />
        <Stack.Screen name="Main" component={Tabs} />
        <Stack.Screen name="PlanHike" component={PlanHike} options={hdr('Rencana Pendakian')} />
        <Stack.Screen name="Contacts" component={Contacts} options={hdr('Kontak Darurat')} />
        <Stack.Screen name="Emergency" component={Emergency} options={hdr('Darurat')} />
        <Stack.Screen name="History" component={History} />
        <Stack.Screen name="HistoryDetail" component={HistoryDetail} />
        <Stack.Screen name="Profile" component={Profile} />
        <Stack.Screen name="SystemStatus" component={SystemStatus} options={hdr('Status Sistem')} />
        <Stack.Screen name="Guide" component={Guide} options={hdr('Pusat Bantuan')} />
        <Stack.Screen name="TestStatus" component={TestStatus} options={hdr('Status Pengujian')} />
        <Stack.Screen name="DataUpdate" component={DataUpdate} options={hdr('Pembaruan Data')} />
        <Stack.Screen name="Chatbot" component={Chatbot} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  const [loaded, error] = useFonts(FONTS);
  if (!loaded && !error) return <View style={{ flex: 1, backgroundColor: G.bg }} />;
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppProvider>
          <Root />
        </AppProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const tb = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: 'rgba(24,62,46,0.96)', paddingHorizontal: 8 },
  item: { flex: 1, alignItems: 'center', paddingTop: 13, paddingHorizontal: 2, gap: 6 },
  itemOn: { backgroundColor: 'rgba(255,255,255,0.05)', borderTopWidth: 2, borderTopColor: G.navLine, paddingTop: 11 },
  icon: { width: 19, height: 19, resizeMode: 'contain' },
  label: { fontSize: 7, lineHeight: 10.5, maxWidth: 72 },
});