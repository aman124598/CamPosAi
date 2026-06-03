import { VibeCategory, SceneVibe } from '../types/types';

// Helper to convert RGB to HSL
export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }

    h /= 6;
  }

  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

// Convert HSL back to a hex string for UI color representation
export function hslToHex(h: number, s: number, l: number): string {
  s /= 100;
  l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

// Classify a single pixel into color categories
export function classifyColor(h: number, s: number, l: number): string {
  if (l < 15) return 'black';
  if (l > 85) return 'white';
  if (s < 12) return 'grey';

  if (h >= 340 || h < 15) {
    return h < 5 && l < 50 ? 'brown' : 'red';
  }
  if (h >= 15 && h < 45) return 'orange';
  if (h >= 45 && h < 70) return 'yellow';
  if (h >= 70 && h < 165) return 'green';
  if (h >= 165 && h < 255) return 'blue';
  if (h >= 255 && h < 310) return 'purple';
  return 'pink';
}

interface RGBA {
  r: number;
  g: number;
  b: number;
}

// Heuristics-based scene vibe analyzer
export function analyzeSceneVibe(pixels: RGBA[]): SceneVibe {
  if (!pixels || pixels.length === 0) {
    return { category: 'indoor', confidence: 0.5, dominantColor: '#5A6275' };
  }

  let totalR = 0, totalG = 0, totalB = 0;
  const colorCounts: { [key: string]: number } = {
    black: 0, white: 0, grey: 0, red: 0, orange: 0, yellow: 0, green: 0, blue: 0, purple: 0, pink: 0, brown: 0
  };

  // Convert pixels and gather statistics
  pixels.forEach((p) => {
    totalR += p.r;
    totalG += p.g;
    totalB += p.b;

    const [h, s, l] = rgbToHsl(p.r, p.g, p.b);
    const colorName = classifyColor(h, s, l);
    colorCounts[colorName] = (colorCounts[colorName] || 0) + 1;
  });

  const count = pixels.length;
  const avgR = totalR / count;
  const avgG = totalG / count;
  const avgB = totalB / count;

  const [avgH, avgS, avgL] = rgbToHsl(avgR, avgG, avgB);
  const hexColor = hslToHex(avgH, avgS, avgL);

  // Find most frequent color
  let dominantColorName = 'grey';
  let maxCount = 0;
  Object.keys(colorCounts).forEach((c) => {
    if (colorCounts[c] > maxCount) {
      maxCount = colorCounts[c];
      dominantColorName = c;
    }
  });

  const brightness = avgL; // brightness from avg Lightness (0-100)

  let category: VibeCategory = 'indoor';
  let confidence = 0.5;

  // Apply heuristics
  if (brightness > 65) {
    if (dominantColorName === 'green' || colorCounts['green'] > count * 0.25) {
      category = 'nature';
      confidence = 0.85;
    } else if (dominantColorName === 'blue' || colorCounts['blue'] > count * 0.25) {
      category = 'beach';
      confidence = 0.80;
    } else if (dominantColorName === 'yellow' || dominantColorName === 'orange' || colorCounts['orange'] > count * 0.2) {
      category = 'fun'; // Playful bright vibe
      confidence = 0.70;
    } else {
      category = 'portrait'; // bright headshot lighting
      confidence = 0.65;
    }
  } else if (brightness >= 35 && brightness <= 65) {
    if (dominantColorName === 'green' || colorCounts['green'] > count * 0.2) {
      category = 'nature';
      confidence = 0.75;
    } else if (dominantColorName === 'grey' || dominantColorName === 'black' || colorCounts['grey'] > count * 0.3) {
      category = 'urban';
      confidence = 0.80;
    } else if (dominantColorName === 'yellow' || dominantColorName === 'orange') {
      // Golden hour colors
      category = 'nature'; // nature/outdoor golden hour
      confidence = 0.65;
    } else {
      category = 'indoor';
      confidence = 0.75;
    }
  } else {
    // Low brightness (< 35) -> Dramatic/Night
    category = 'dramatic';
    confidence = 0.85;
  }

  // Smooth out auto vibe to only return standard categories
  return {
    category,
    confidence,
    dominantColor: hexColor,
  };
}
