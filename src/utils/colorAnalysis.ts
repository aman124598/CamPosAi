import { Skia } from '@shopify/react-native-skia';
import { hslToHex, rgbToHsl } from '../engine/sceneAnalyzer';

interface RGBA {
  r: number;
  g: number;
  b: number;
  a: number;
}

/**
 * Extracts raw pixel values from a base64 encoded image using high-performance Skia APIs
 */
export function extractPixelsFromBase64(base64: string, sampleCount: number = 300): RGBA[] {
  try {
    const data = Skia.Data.fromBase64(base64);
    const image = Skia.Image.MakeImageFromEncoded(data);
    if (!image) {
      console.warn('Failed to parse Skia Image from base64 data.');
      return [];
    }

    const width = image.width();
    const height = image.height();

    // Read pixels into a Uint8Array
    const pixelBytes = image.readPixels(0, 0, {
      width,
      height,
      colorType: 4, // RGBA 8888
      alphaType: 1, // Opaque
    });

    if (!pixelBytes) {
      console.warn('Could not read pixels from Skia image.');
      return [];
    }

    const pixels: RGBA[] = [];
    const step = Math.max(1, Math.floor((width * height) / sampleCount));

    // Sample pixels uniformly
    for (let i = 0; i < pixelBytes.length; i += step * 4) {
      if (i + 3 < pixelBytes.length) {
        pixels.push({
          r: pixelBytes[i],
          g: pixelBytes[i + 1],
          b: pixelBytes[i + 2],
          a: pixelBytes[i + 3],
        });
      }
    }

    return pixels;
  } catch (error) {
    console.error('Error extracting pixels via Skia:', error);
    return [];
  }
}

/**
 * Runs a simplified k-means clustering on the sampled pixels to find dominant color clusters
 */
export function getDominantColors(pixels: RGBA[], k: number = 3): string[] {
  if (!pixels || pixels.length === 0) {
    return ['#00F5FF', '#FF006E', '#8B5CF6']; // default theme colors
  }

  // Initialize centroids randomly from the pixel set
  let centroids: RGBA[] = [];
  for (let i = 0; i < k; i++) {
    const randomIdx = Math.floor(Math.random() * pixels.length);
    centroids.push({ ...pixels[randomIdx] });
  }

  const maxIterations = 5;
  for (let iter = 0; iter < maxIterations; iter++) {
    // Assign pixels to closest centroid
    const clusters: RGBA[][] = Array.from({ length: k }, () => []);

    pixels.forEach((p) => {
      let minDist = Infinity;
      let closestCentroidIdx = 0;

      centroids.forEach((c, idx) => {
        const dist = Math.pow(p.r - c.r, 2) + Math.pow(p.g - c.g, 2) + Math.pow(p.b - c.b, 2);
        if (dist < minDist) {
          minDist = dist;
          closestCentroidIdx = idx;
        }
      });

      clusters[closestCentroidIdx].push(p);
    });

    // Update centroids
    centroids = centroids.map((c, idx) => {
      const cluster = clusters[idx];
      if (cluster.length === 0) return c; // keep old if empty

      let sumR = 0, sumG = 0, sumB = 0;
      cluster.forEach((p) => {
        sumR += p.r;
        sumG += p.g;
        sumB += p.b;
      });

      return {
        r: Math.round(sumR / cluster.length),
        g: Math.round(sumG / cluster.length),
        b: Math.round(sumB / cluster.length),
        a: 255,
      };
    });
  }

  // Sort centroids by the size of their clusters (largest cluster first)
  return centroids.map((c) => {
    const [h, s, l] = rgbToHsl(c.r, c.g, c.b);
    return hslToHex(h, s, l);
  });
}
export const COLOR_SWAP_MODES = { K_MEANS: 'k_means' };
