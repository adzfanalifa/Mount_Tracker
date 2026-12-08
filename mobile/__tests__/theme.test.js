import { darkColor, G, tc, PALETTES } from '../src/theme';

const lum = (hex) => {
  const v = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16) / 255);
  return (Math.max(r, g, b) + Math.min(r, g, b)) / 2;
};

describe('tema terang/gelap', () => {
  test('mode terang memakai warna asli desain', () => {
    expect(tc('#F5F7F2')).toBe('#F5F7F2');
    expect(G.bg).toBe('#F5F7F2');
    expect(G.text).toBe('#263E31');
  });

  test('mode gelap: latar jadi gelap, teks jadi terang', () => {
    expect(lum(darkColor('#F5F7F2'))).toBeLessThan(0.15); // latar halaman
    expect(lum(darkColor('#263E31'))).toBeGreaterThan(0.7); // teks utama
  });

  test('mode gelap: kartu (putih) sedikit lebih terang dari latar', () => {
    expect(lum(darkColor('#FFFFFF'))).toBeGreaterThan(lum(darkColor('#F5F7F2')));
  });

  test('overlay/bayangan gelap tetap gelap, transparansi dipertahankan', () => {
    expect(darkColor('rgba(16,38,30,0.35)')).toBe('rgba(16,38,30,0.35)');
    expect(darkColor('rgba(246,248,239,0.5)')).toMatch(/^rgba\(\d+,\d+,\d+,0\.5\)$/);
  });

  test('palet terang dan gelap punya token yang sama', () => {
    expect(Object.keys(PALETTES.dark).sort()).toEqual(Object.keys(PALETTES.light).sort());
    expect(PALETTES.dark.bg).not.toBe(PALETTES.light.bg);
  });
});
