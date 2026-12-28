export interface SiteThemeConfig {
  id: string;
  presetId: string;
  primaryColor: string;
  accentColor: string;
  lightBgColor: string;
  lightSurfaceColor: string;
  darkBgColor: string;
  published: boolean;
  updatedAt?: string;
}

export interface SiteThemePreset {
  id: string;
  name: string;
  subtitle: string;
  primaryColor: string;
  accentColor: string;
  lightBgColor: string;
  lightSurfaceColor: string;
  darkBgColor: string;
}

export const DEFAULT_SITE_THEME: SiteThemeConfig = {
  id: 'main',
  presetId: 'royal-navy-gold',
  primaryColor: '#06285C',
  accentColor: '#FFC928',
  lightBgColor: '#F7F9FE',
  lightSurfaceColor: '#FFFFFF',
  darkBgColor: '#071429',
  published: true,
};

export const SITE_THEME_PRESETS: SiteThemePreset[] = [
  {
    id: 'royal-navy-gold',
    name: 'Royal Navy & Gold',
    subtitle: 'Crisp scholarly royal navy with bright blue & warm gold',
    primaryColor: '#06285C',
    accentColor: '#FFC928',
    lightBgColor: '#F7F9FE',
    lightSurfaceColor: '#FFFFFF',
    darkBgColor: '#071429',
  },
  {
    id: 'royal-maroon',
    name: 'Royal Maroon & Warm Cream',
    subtitle: 'Signature heritage maroon with saffron gold & cream',
    primaryColor: '#6B1224',
    accentColor: '#F3B73F',
    lightBgColor: '#FBF6EE',
    lightSurfaceColor: '#FFFDF9',
    darkBgColor: '#18080C',
  },
  {
    id: 'classic-navy',
    name: 'Classic Navy & Gold',
    subtitle: 'Crisp scholarly navy blue with golden highlights',
    primaryColor: '#102544',
    accentColor: '#FACC15',
    lightBgColor: '#F8FAFC',
    lightSurfaceColor: '#FFFFFF',
    darkBgColor: '#0B1528',
  },
  {
    id: 'forest-emerald',
    name: 'Forest Emerald & Mint Cream',
    subtitle: 'Calm study green with warm amber accents',
    primaryColor: '#0F4C3A',
    accentColor: '#F59E0B',
    lightBgColor: '#F4FBF8',
    lightSurfaceColor: '#FFFFFF',
    darkBgColor: '#071E17',
  },
  {
    id: 'deep-indigo',
    name: 'Deep Indigo & Saffron',
    subtitle: 'Modern midnight indigo with bright saffron gold',
    primaryColor: '#1E2A69',
    accentColor: '#FBBF24',
    lightBgColor: '#F5F7FF',
    lightSurfaceColor: '#FFFFFF',
    darkBgColor: '#0D122E',
  },
  {
    id: 'imperial-purple',
    name: 'Imperial Purple & Rose Gold',
    subtitle: 'Rich violet palette with soft champagne gold',
    primaryColor: '#4C1D95',
    accentColor: '#F4B860',
    lightBgColor: '#FAF6FF',
    lightSurfaceColor: '#FFFFFF',
    darkBgColor: '#180B2E',
  },
  {
    id: 'deep-teal',
    name: 'Ocean Teal & Tangerine',
    subtitle: 'Fresh coastal teal with energetic warm orange',
    primaryColor: '#0F5E66',
    accentColor: '#FB923C',
    lightBgColor: '#F2FAFA',
    lightSurfaceColor: '#FFFFFF',
    darkBgColor: '#072126',
  },
  {
    id: 'terracotta-rust',
    name: 'Terracotta & Ivory',
    subtitle: 'Warm burnt sienna with soft ivory parchment',
    primaryColor: '#8A2B17',
    accentColor: '#F5B731',
    lightBgColor: '#FCF6F1',
    lightSurfaceColor: '#FFFDFB',
    darkBgColor: '#200B06',
  },
  {
    id: 'obsidian-cyan',
    name: 'Obsidian Slate & Sky',
    subtitle: 'High-contrast slate charcoal with sky cyan',
    primaryColor: '#18212F',
    accentColor: '#38BDF8',
    lightBgColor: '#F4F6F9',
    lightSurfaceColor: '#FFFFFF',
    darkBgColor: '#090D14',
  },
];

const HEX_6_RE = /^#([0-9a-fA-F]{6})$/;
const HEX_3_RE = /^#([0-9a-fA-F]{3})$/;

export function normalizeHex(input: string | undefined, fallback: string): string {
  const raw = (input || '').trim();
  if (HEX_6_RE.test(raw)) return raw.toUpperCase();
  const shortMatch = raw.match(HEX_3_RE);
  if (shortMatch) {
    const [r, g, b] = shortMatch[1].split('');
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback.toUpperCase();
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = normalizeHex(hex, '#6B1224').slice(1);
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function mixHex(hexA: string, hexB: string, weightB: number): string {
  const w = Math.max(0, Math.min(1, weightB));
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  return rgbToHex(
    r1 * (1 - w) + r2 * w,
    g1 * (1 - w) + g2 * w,
    b1 * (1 - w) + b2 * w
  );
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function pickContrastInk(bgHex: string, darkInk: string, lightInk = '#FFFFFF'): string {
  return relativeLuminance(bgHex) > 0.36 ? darkInk : lightInk;
}

export interface ComputedThemeTokens {
  primary: string;
  primarySoft: string;
  brandDeep: string;
  brandBright: string;
  brandFooter: string;
  heroMuted: string;
  softTint: string;
  accent: string;
  accentHoverLight: string;
  accentHoverDark: string;
  accentInk: string;
  primaryInk: string;
  lightBg: string;
  lightSurface: string;
  lightSoft: string;
  lightLine: string;
  lightText: string;
  lightMuted: string;
  darkBg: string;
  darkSurface: string;
  darkSoft: string;
  darkSoftHover: string;
  darkLine: string;
  darkText: string;
  darkMuted: string;
}

export function computeThemeTokens(config: Partial<SiteThemeConfig>): ComputedThemeTokens {
  const primary = normalizeHex(config.primaryColor, DEFAULT_SITE_THEME.primaryColor);
  const accent = normalizeHex(config.accentColor, DEFAULT_SITE_THEME.accentColor);
  const lightBg = normalizeHex(config.lightBgColor, DEFAULT_SITE_THEME.lightBgColor);
  const lightSurface = normalizeHex(config.lightSurfaceColor, DEFAULT_SITE_THEME.lightSurfaceColor);
  const defaultDerivedDark = mixHex('#08080A', primary, 0.16);
  const darkBg = normalizeHex(config.darkBgColor, defaultDerivedDark);

  const isDefaultRoyalNavy =
    primary === '#06285C' &&
    accent === '#FFC928' &&
    lightBg === '#F7F9FE' &&
    lightSurface === '#FFFFFF' &&
    darkBg === '#071429';

  if (isDefaultRoyalNavy) {
    return {
      primary: '#06285C',
      primarySoft: '#0B3C82',
      brandDeep: '#041B40',
      brandBright: '#0B5ED7',
      brandFooter: '#06285C',
      heroMuted: '#D8E4F8',
      softTint: '#EAF1FD',
      accent: '#FFC928',
      accentHoverLight: '#EAB308',
      accentHoverDark: '#FFD659',
      accentInk: '#06285C',
      primaryInk: '#FFFFFF',
      lightBg: '#F7F9FE',
      lightSurface: '#FFFFFF',
      lightSoft: '#EAF1FD',
      lightLine: '#E1E8F5',
      lightText: '#06285C',
      lightMuted: '#4A628A',
      darkBg: '#071429',
      darkSurface: '#0D1F3C',
      darkSoft: '#132C52',
      darkSoftHover: '#1A3A6A',
      darkLine: '#214070',
      darkText: '#F2F6FC',
      darkMuted: '#A9BDD9',
    };
  }

  const isDefaultMaroon =
    primary === '#6B1224' &&
    accent === '#F3B73F' &&
    lightBg === '#FBF6EE' &&
    lightSurface === '#FFFDF9' &&
    darkBg === '#18080C';

  if (isDefaultMaroon) {
    return {
      primary: '#6B1224',
      primarySoft: '#85182F',
      brandDeep: '#540C1A',
      brandBright: '#7F172D',
      brandFooter: '#3B0712',
      heroMuted: '#EAD9DC',
      softTint: '#EEF2F8',
      accent: '#F3B73F',
      accentHoverLight: '#D99B26',
      accentHoverDark: '#FBD16D',
      accentInk: '#6B1224',
      primaryInk: '#FFFFFF',
      lightBg: '#FBF6EE',
      lightSurface: '#FFFDF9',
      lightSoft: '#F4EAD9',
      lightLine: '#E6D7C3',
      lightText: '#241418',
      lightMuted: '#6E5A5E',
      darkBg: '#18080C',
      darkSurface: '#240D13',
      darkSoft: '#31121B',
      darkSoftHover: '#421825',
      darkLine: '#4A1F2B',
      darkText: '#FDF6EC',
      darkMuted: '#D2B8BD',
    };
  }

  const lightText = mixHex('#181316', primary, 0.16);
  const primaryInk = pickContrastInk(primary, lightText, '#FFFFFF');
  const accentInk = pickContrastInk(accent, mixHex('#141115', primary, 0.35), '#FFFFFF');

  return {
    primary,
    primarySoft: mixHex(primary, '#FFFFFF', 0.12),
    brandDeep: mixHex(primary, '#000000', 0.22),
    brandBright: mixHex(primary, '#FFFFFF', 0.15),
    brandFooter: mixHex(primary, '#000000', 0.44),
    heroMuted: mixHex(primary, '#FFFFFF', 0.8),
    softTint: mixHex('#FFFFFF', primary, 0.08),
    accent,
    accentHoverLight: mixHex(accent, '#000000', 0.14),
    accentHoverDark: mixHex(accent, '#FFFFFF', 0.22),
    accentInk,
    primaryInk,
    lightBg,
    lightSurface,
    lightSoft: mixHex(lightBg, primary, 0.06),
    lightLine: mixHex(lightBg, primary, 0.14),
    lightText,
    lightMuted: mixHex('#5E585B', primary, 0.18),
    darkBg,
    darkSurface: mixHex(darkBg, primary, 0.16),
    darkSoft: mixHex(darkBg, primary, 0.28),
    darkSoftHover: mixHex(darkBg, primary, 0.38),
    darkLine: mixHex(darkBg, primary, 0.46),
    darkText: mixHex('#FFFFFF', lightBg, 0.32),
    darkMuted: mixHex('#E5E7EB', primary, 0.24),
  };
}

export function applySiteThemeToDom(config: Partial<SiteThemeConfig>, mode: 'light' | 'dark'): void {
  if (typeof document === 'undefined') return;
  const tokens = computeThemeTokens(config);
  const root = document.documentElement;
  const isDark = mode === 'dark';

  root.style.setProperty('--navy', tokens.primary);
  root.style.setProperty('--navy-soft', tokens.primarySoft);
  root.style.setProperty('--brand-deep', tokens.brandDeep);
  root.style.setProperty('--brand-bright', tokens.brandBright);
  root.style.setProperty('--brand-footer', tokens.brandFooter);
  root.style.setProperty('--hero-muted', tokens.heroMuted);
  root.style.setProperty('--soft-tint', tokens.softTint);

  root.style.setProperty('--yellow', tokens.accent);
  root.style.setProperty('--yellow-hover', isDark ? tokens.accentHoverDark : tokens.accentHoverLight);
  root.style.setProperty('--accent-ink', tokens.accentInk);
  root.style.setProperty('--primary-ink', tokens.primaryInk);

  root.style.setProperty('--light-bg', tokens.lightBg);
  root.style.setProperty('--light-surface', tokens.lightSurface);
  root.style.setProperty('--light-soft', tokens.lightSoft);
  root.style.setProperty('--light-line', tokens.lightLine);
  root.style.setProperty('--light-text', tokens.lightText);
  root.style.setProperty('--light-muted', tokens.lightMuted);

  root.style.setProperty('--dark-bg', tokens.darkBg);
  root.style.setProperty('--dark-surface', tokens.darkSurface);
  root.style.setProperty('--dark-soft', tokens.darkSoft);
  root.style.setProperty('--dark-soft-hover', tokens.darkSoftHover);
  root.style.setProperty('--dark-line', tokens.darkLine);
  root.style.setProperty('--dark-text', tokens.darkText);
  root.style.setProperty('--dark-muted', tokens.darkMuted);

  root.style.setProperty('--bg', isDark ? tokens.darkBg : tokens.lightBg);
  root.style.setProperty('--surface', isDark ? tokens.darkSurface : tokens.lightSurface);
  root.style.setProperty('--soft', isDark ? tokens.darkSoft : tokens.lightSoft);
  root.style.setProperty('--line', isDark ? tokens.darkLine : tokens.lightLine);
  root.style.setProperty('--text', isDark ? tokens.darkText : tokens.lightText);
  root.style.setProperty('--muted', isDark ? tokens.darkMuted : tokens.lightMuted);

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', tokens.primary);
  }
}
