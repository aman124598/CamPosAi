import { Skia, SkPath } from '@shopify/react-native-skia';
import { PoseTemplate, BoundingBox, NormalizedKeypoint } from '../types/types';
import { SKELETON_CONNECTIONS } from './constants';

interface ScreenPoint {
  x: number;
  y: number;
}

/**
 * Maps a normalized keypoint to actual screen coordinates based on an active bounding box or screen dimensions
 */
export function getScreenCoords(
  kp: NormalizedKeypoint,
  bbox: BoundingBox | null,
  screenWidth: number,
  screenHeight: number
): ScreenPoint {
  if (bbox) {
    // Map relative to detected person's bounding box
    return {
      x: bbox.xMin + kp.x * bbox.width,
      y: bbox.yMin + kp.y * bbox.height,
    };
  } else {
    // No person detected -> Center in screen at standard default scale
    const targetScale = 0.55;
    const targetWidth = screenWidth * targetScale;
    const targetHeight = screenHeight * targetScale;
    const xOffset = (screenWidth - targetWidth) / 2;
    const yOffset = (screenHeight - targetHeight) * 0.35; // slightly higher than center

    return {
      x: xOffset + kp.x * targetWidth,
      y: yOffset + kp.y * targetHeight,
    };
  }
}

/**
 * Builds a composite Skia Path for the skeleton overlay
 */
export function buildPoseSkiaPaths(
  pose: PoseTemplate,
  bbox: BoundingBox | null,
  screenWidth: number,
  screenHeight: number
): { skeletonPath: SkPath; headPath: SkPath; jointPoints: ScreenPoint[] } {
  const skeletonPath = Skia.Path.Make();
  const headPath = Skia.Path.Make();
  const jointPoints: ScreenPoint[] = [];

  // 1. Map all template keypoints to screen coordinates
  const screenCoords = pose.keypoints.map((kp) => {
    const pt = getScreenCoords(kp, bbox, screenWidth, screenHeight);
    return pt;
  });

  // 2. Head circle construction
  // Average ears or shoulders for size and position
  const nose = screenCoords[0];
  const lEar = screenCoords[3];
  const rEar = screenCoords[4];
  const lShoulder = screenCoords[5];
  const rShoulder = screenCoords[6];

  let headCenter = nose;
  let headRadius = screenWidth * 0.05; // default size

  if (lEar && rEar) {
    headCenter = {
      x: (lEar.x + rEar.x) / 2,
      y: (lEar.y + rEar.y) / 2,
    };
    headRadius = Math.max(20, Math.sqrt(Math.pow(lEar.x - rEar.x, 2) + Math.pow(lEar.y - rEar.y, 2)) * 0.6);
  } else if (lShoulder && rShoulder) {
    headCenter = {
      x: (lShoulder.x + rShoulder.x) / 2,
      y: (lShoulder.y + rShoulder.y) / 2 - (rShoulder.x - lShoulder.x) * 0.5,
    };
    headRadius = Math.max(20, (rShoulder.x - lShoulder.x) * 0.28);
  }

  headPath.addCircle(headCenter.x, headCenter.y, headRadius);

  // 3. Connect bones smoothly
  // Group keypoints into limbs for smooth bezier curves rather than straight lines
  const limbGroups = [
    { name: 'left_arm', indices: [5, 7, 9] },  // Shoulder -> Elbow -> Wrist
    { name: 'right_arm', indices: [6, 8, 10] }, // Shoulder -> Elbow -> Wrist
    { name: 'left_leg', indices: [11, 13, 15] }, // Hip -> Knee -> Ankle
    { name: 'right_leg', indices: [12, 14, 16] }, // Hip -> Knee -> Ankle
  ];

  const processedBonePairs = new Set<string>();

  limbGroups.forEach((group) => {
    const pt1 = screenCoords[group.indices[0]];
    const pt2 = screenCoords[group.indices[1]];
    const pt3 = screenCoords[group.indices[2]];

    if (pt1 && pt2 && pt3) {
      // Draw arm/leg as a smooth quadratic or cubic bezier curve
      skeletonPath.moveTo(pt1.x, pt1.y);
      
      // Control point is elbow/knee shifted slightly to create organic bend
      const ctrlX = pt2.x;
      const ctrlY = pt2.y;
      
      skeletonPath.quadTo(ctrlX, ctrlY, pt3.x, pt3.y);

      // Record which bones were drawn to avoid duplicate straight lines
      processedBonePairs.add(`${group.indices[0]}-${group.indices[1]}`);
      processedBonePairs.add(`${group.indices[1]}-${group.indices[2]}`);
    }
  });

  // Draw remaining straight connections (e.g. shoulders, hips, collar, torso)
  SKELETON_CONNECTIONS.forEach(([i1, i2]) => {
    const key = `${i1}-${i2}`;
    const reverseKey = `${i2}-${i1}`;
    
    if (!processedBonePairs.has(key) && !processedBonePairs.has(reverseKey)) {
      const pt1 = screenCoords[i1];
      const pt2 = screenCoords[i2];
      
      // Skip facial connections to avoid cluttering, nose is enough
      if (i1 < 5 || i2 < 5) return;

      if (pt1 && pt2) {
        skeletonPath.moveTo(pt1.x, pt1.y);
        skeletonPath.lineTo(pt2.x, pt2.y);
      }
    }
  });

  // 4. Collect joint points for pulsing circles (excluding face except nose)
  pose.keypoints.forEach((kp, idx) => {
    if (idx === 0 || idx >= 5) {
      const pt = screenCoords[idx];
      if (pt) {
        jointPoints.push(pt);
      }
    }
  });

  return {
    skeletonPath,
    headPath,
    jointPoints,
  };
}
