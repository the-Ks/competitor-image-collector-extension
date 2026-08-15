import type { CSSProperties } from 'react';
import type { UiDemoProductVisual } from '../types/ui';

export const FALLBACK_PRODUCT_ACCENT = '#A8A8A3';
export const FALLBACK_PRODUCT_THEME_SOURCE = '#4F6BED';

type RGB = {
  r: number;
  g: number;
  b: number;
};

type HSL = {
  h: number;
  s: number;
  l: number;
};

export type ProductLightTheme = {
  source: string;
  background: string;
  band: string;
  border: string;
  tagBackground: string;
  rgb: string;
  text: '#17213A';
};

const dominantColorCache = new Map<string, string>();

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function parseHexColor(value: string | undefined): RGB | null {
  if (!value) return null;
  const normalized = value.trim();
  const shortMatch = normalized.match(/^#([0-9a-f]{3})$/i);
  if (shortMatch) {
    const [, hex] = shortMatch;
    return {
      r: Number.parseInt(`${hex[0]}${hex[0]}`, 16),
      g: Number.parseInt(`${hex[1]}${hex[1]}`, 16),
      b: Number.parseInt(`${hex[2]}${hex[2]}`, 16),
    };
  }

  const longMatch = normalized.match(/^#([0-9a-f]{6})$/i);
  if (!longMatch) return null;
  const [, hex] = longMatch;
  return {
    r: Number.parseInt(hex.slice(0, 2), 16),
    g: Number.parseInt(hex.slice(2, 4), 16),
    b: Number.parseInt(hex.slice(4, 6), 16),
  };
}

function rgbToHsl({ r, g, b }: RGB): HSL {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;
  const l = (max + min) / 2;

  if (delta === 0) return { h: 0, s: 0, l };

  const s = delta / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === red) h = ((green - blue) / delta) % 6;
  else if (max === green) h = (blue - red) / delta + 2;
  else h = (red - green) / delta + 4;

  return { h: h * 60 < 0 ? h * 60 + 360 : h * 60, s, l };
}

function hslToRgb({ h, s, l }: HSL): RGB {
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const x = chroma * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - chroma / 2;
  const rgbPrime: [number, number, number] =
    h < 60
      ? [chroma, x, 0]
      : h < 120
        ? [x, chroma, 0]
        : h < 180
          ? [0, chroma, x]
          : h < 240
            ? [0, x, chroma]
            : h < 300
              ? [x, 0, chroma]
              : [chroma, 0, x];
  const [r1, g1, b1] = rgbPrime;

  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}

function rgbToHex({ r, g, b }: RGB) {
  return `#${[r, g, b].map((value) => clamp(Math.round(value), 0, 255).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

function relativeLuminance({ r, g, b }: RGB) {
  const channel = (value: number) => {
    const normalized = value / 255;
    return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(foreground: string, background: string) {
  const fg = parseHexColor(foreground);
  const bg = parseHexColor(background);
  if (!fg || !bg) return 0;
  const fgLuminance = relativeLuminance(fg);
  const bgLuminance = relativeLuminance(bg);
  const lighter = Math.max(fgLuminance, bgLuminance);
  const darker = Math.min(fgLuminance, bgLuminance);
  return (lighter + 0.05) / (darker + 0.05);
}

function isUsefulPixel(r: number, g: number, b: number, alpha: number) {
  if (alpha < 80) return false;
  const lightness = (Math.max(r, g, b) + Math.min(r, g, b)) / 510;
  if (lightness > 0.92 || lightness < 0.08) return false;
  return true;
}

export function normalizeProductAccent(color: string | undefined): string {
  if (!color) return FALLBACK_PRODUCT_ACCENT;
  const rgb = parseHexColor(color);
  if (!rgb) return FALLBACK_PRODUCT_ACCENT;
  const hsl = rgbToHsl(rgb);
  const normalized = {
    h: hsl.h,
    s: clamp(hsl.s, 0.18, 0.55),
    l: clamp(hsl.l, 0.35, 0.7),
  };
  return rgbToHex(hslToRgb(normalized));
}

export function createLightProductTheme(color: string | undefined): ProductLightTheme {
  const rgb = parseHexColor(color);
  const source = rgb ? rgbToHex(rgb) : FALLBACK_PRODUCT_THEME_SOURCE;
  const hsl = rgbToHsl(parseHexColor(source) ?? { r: 79, g: 107, b: 237 });
  const hue = hsl.s < 0.04 ? rgbToHsl(parseHexColor(FALLBACK_PRODUCT_THEME_SOURCE) ?? { r: 79, g: 107, b: 237 }).h : hsl.h;
  const saturation = clamp(hsl.s, 0.12, 0.32);
  const background = rgbToHex(hslToRgb({ h: hue, s: saturation * 0.54, l: 0.94 }));
  const band = rgbToHex(hslToRgb({ h: hue, s: saturation * 0.72, l: 0.82 }));
  const border = rgbToHex(hslToRgb({ h: hue, s: saturation * 0.82, l: 0.72 }));
  const tagBackground = rgbToHex(hslToRgb({ h: hue, s: saturation * 0.5, l: 0.9 }));
  const safeBackground = contrastRatio('#17213A', background) >= 7 ? background : '#EAF0FF';
  const safeBand = contrastRatio('#17213A', band) >= 4.5 ? band : '#C8D2FF';
  const safeBorder = contrastRatio('#17213A', border) >= 3 ? border : '#AEBBF7';
  const bandRgb = parseHexColor(safeBand) ?? { r: 200, g: 210, b: 255 };
  return {
    source,
    background: safeBackground,
    band: safeBand,
    border: safeBorder,
    tagBackground,
    rgb: `${bandRgb.r} ${bandRgb.g} ${bandRgb.b}`,
    text: '#17213A',
  };
}

export const FALLBACK_PRODUCT_LIGHT_THEME = createLightProductTheme(FALLBACK_PRODUCT_THEME_SOURCE);

export function productLightThemeStyle(theme: ProductLightTheme = FALLBACK_PRODUCT_LIGHT_THEME): CSSProperties {
  return {
    '--product-theme-bg': theme.background,
    '--product-theme-band': theme.band,
    '--product-theme-border': theme.border,
    '--product-theme-tag': theme.tagBackground,
    '--product-theme-rgb': theme.rgb,
    '--product-theme-text': theme.text,
  } as CSSProperties;
}

export function productAccentStyle(visual?: UiDemoProductVisual | null): CSSProperties {
  const accent = normalizeProductAccent(visual?.dominantColor);
  const rgb = parseHexColor(accent) ?? parseHexColor(FALLBACK_PRODUCT_ACCENT);
  const triplet = rgb ? `${rgb.r} ${rgb.g} ${rgb.b}` : '168 168 163';
  return {
    '--product-accent': accent,
    '--product-accent-rgb': triplet,
  } as CSSProperties;
}

export function extractDominantColorFromImage(
  image: HTMLImageElement | HTMLCanvasElement,
  cacheKey: string,
): string {
  const cached = dominantColorCache.get(cacheKey);
  if (cached) return cached;

  try {
    const canvas = document.createElement('canvas');
    const size = 32;
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) {
      dominantColorCache.set(cacheKey, FALLBACK_PRODUCT_ACCENT);
      return FALLBACK_PRODUCT_ACCENT;
    }
    context.drawImage(image, 0, 0, size, size);
    const pixels = context.getImageData(0, 0, size, size).data;
    let r = 0;
    let g = 0;
    let b = 0;
    let count = 0;

    for (let index = 0; index < pixels.length; index += 4) {
      const red = pixels[index];
      const green = pixels[index + 1];
      const blue = pixels[index + 2];
      const alpha = pixels[index + 3];
      if (!isUsefulPixel(red, green, blue, alpha)) continue;
      r += red;
      g += green;
      b += blue;
      count += 1;
    }

    const accent =
      count === 0
        ? FALLBACK_PRODUCT_ACCENT
        : normalizeProductAccent(rgbToHex({ r: r / count, g: g / count, b: b / count }));
    dominantColorCache.set(cacheKey, accent);
    return accent;
  } catch {
    dominantColorCache.set(cacheKey, FALLBACK_PRODUCT_ACCENT);
    return FALLBACK_PRODUCT_ACCENT;
  }
}

export function extractLightThemeFromImage(
  image: HTMLImageElement | HTMLCanvasElement,
  cacheKey: string,
): ProductLightTheme {
  const dominant = extractDominantColorFromImage(image, cacheKey);
  return dominant === FALLBACK_PRODUCT_ACCENT ? FALLBACK_PRODUCT_LIGHT_THEME : createLightProductTheme(dominant);
}

export function clearProductAccentCacheForTests() {
  dominantColorCache.clear();
}

export function productAccentCacheSizeForTests() {
  return dominantColorCache.size;
}
