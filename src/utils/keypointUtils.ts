import { LiveKeypoint, BoundingBox, NormalizedKeypoint, PoseTemplate } from '../types/types';

/**
 * Calculates the bounding box of a detected person from their live keypoints
 */
export function calculateBoundingBox(
  keypoints: LiveKeypoint[],
  minConfidence: number = 0.3,
  padding: number = 0.15 // padding as a fraction of height/width
): BoundingBox | null {
  const validKeypoints = keypoints.filter(
    (kp) => kp.score >= minConfidence && kp.x >= 0 && kp.y >= 0
  );

  if (validKeypoints.length < 4) {
    return null; // Not enough keypoints detected to construct a reliable bounding box
  }

  let xMin = Infinity;
  let yMin = Infinity;
  let xMax = -Infinity;
  let yMax = -Infinity;

  validKeypoints.forEach((kp) => {
    if (kp.x < xMin) xMin = kp.x;
    if (kp.y < yMin) yMin = kp.y;
    if (kp.x > xMax) xMax = kp.x;
    if (kp.y > yMax) yMax = kp.y;
  });

  let width = xMax - xMin;
  let height = yMax - yMin;

  // Add padding to make the overlay fit naturally
  const xPadding = width * padding;
  const yPadding = height * padding;

  xMin = Math.max(0, xMin - xPadding);
  yMin = Math.max(0, yMin - yPadding);
  xMax = xMax + xPadding;
  yMax = yMax + yPadding;
  width = xMax - xMin;
  height = yMax - yMin;

  return { xMin, yMin, xMax, yMax, width, height };
}

/**
 * Normalizes live keypoints relative to their bounding box (maps them to 0.0 - 1.0)
 */
export function normalizeLiveKeypoints(
  keypoints: LiveKeypoint[],
  bbox: BoundingBox
): NormalizedKeypoint[] {
  return keypoints.map((kp) => {
    if (kp.x < 0 || kp.y < 0 || kp.score < 0.2) {
      return { name: kp.name, x: -1, y: -1 };
    }
    
    const xNorm = (kp.x - bbox.xMin) / bbox.width;
    const yNorm = (kp.y - bbox.yMin) / bbox.height;
    
    return {
      name: kp.name,
      x: Math.max(0.0, Math.min(1.0, xNorm)),
      y: Math.max(0.0, Math.min(1.0, yNorm)),
    };
  });
}

/**
 * Computes Pose Alignment Match Score (0 - 100) using Euclidean Distance between keypoints
 */
export function calculatePoseSimilarity(
  liveNormalized: NormalizedKeypoint[],
  target: NormalizedKeypoint[]
): number {
  let matchedCount = 0;
  let sumSquaredDist = 0;

  // Match corresponding keypoints
  target.forEach((tKp) => {
    const lKp = liveNormalized.find((lk) => lk.name === tKp.name);
    
    // Only compare if the live keypoint is valid (not -1)
    if (lKp && lKp.x >= 0 && lKp.y >= 0) {
      const distSq = Math.pow(lKp.x - tKp.x, 2) + Math.pow(lKp.y - tKp.y, 2);
      sumSquaredDist += distSq;
      matchedCount++;
    }
  });

  if (matchedCount < 5) {
    return 0; // Not enough joints matched to score
  }

  // Mean distance per matched keypoint
  const meanDist = Math.sqrt(sumSquaredDist / matchedCount);
  
  // Convert distance to a similarity score (0.0 to 1.0 -> 0% to 100%)
  // A mean normalized distance of 0.25 is considered poor matching (0% score)
  const maxAcceptableDist = 0.25;
  const similarity = Math.max(0, 1 - meanDist / maxAcceptableDist);

  return Math.round(similarity * 100);
}

/**
 * Applies a smooth Exponential Moving Average (EMA) to prevent bounding box jitter
 */
export function smoothBoundingBox(
  current: BoundingBox,
  previous: BoundingBox | null,
  alpha: number = 0.2 // Smoothing factor (lower = smoother but slower lag)
): BoundingBox {
  if (!previous) return current;

  return {
    xMin: previous.xMin + alpha * (current.xMin - previous.xMin),
    yMin: previous.yMin + alpha * (current.yMin - previous.yMin),
    xMax: previous.xMax + alpha * (current.xMax - previous.xMax),
    yMax: previous.yMax + alpha * (current.yMax - previous.yMax),
    width: previous.width + alpha * (current.width - previous.width),
    height: previous.height + alpha * (current.height - previous.height),
  };
}
