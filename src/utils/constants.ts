import { Dimensions } from 'react-native';

const getSafeWindowDimensions = () => {
  if (Dimensions?.get) {
    return Dimensions.get('window');
  }

  if (typeof window !== 'undefined') {
    return {
      width: window.innerWidth || 0,
      height: window.innerHeight || 0,
      scale: 1,
      fontScale: 1,
    };
  }

  return { width: 0, height: 0, scale: 1, fontScale: 1 };
};

const { width, height } = getSafeWindowDimensions();

export const COLORS = {
  bgPrimary: '#0A0E1A',
  bgCard: 'rgba(255, 255, 255, 0.08)',
  bgCardDark: 'rgba(10, 14, 26, 0.75)',
  accentCyan: '#00F5FF',
  accentMagenta: '#FF006E',
  accentPurple: '#8B5CF6',
  textPrimary: '#FFFFFF',
  textSecondary: 'rgba(255, 255, 255, 0.6)',
  success: '#22C55E',
  error: '#EF4444',
  grey: '#9CA3AF',
  borderLight: 'rgba(255, 255, 255, 0.1)',
  glassGlow: 'rgba(0, 245, 255, 0.15)',
};

export const FONTS = {
  heading: 'Outfit',
  body: 'Inter',
};

export const LAYOUT = {
  windowWidth: width,
  windowHeight: height,
  blurAmount: 20,
  cardRadius: 24,
  chipRadius: 16,
};

export const ENGINE_CONFIG = {
  POSE_MODEL_URL: 'https://huggingface.co/software-mansion/executorch-models/resolve/main/movenet_singlepose_lightning.pte', // Standard MoveNet Lightning model
  POSE_MODEL_FILENAME: 'movenet_singlepose_lightning.pte',
  KEYPOINT_CONFIDENCE_THRESHOLD: 0.35,
  VIBE_ANALYSIS_INTERVAL_MS: 3000,
  SCENE_ANALYSIS_SAMPLE_PIXELS: 500,
};

// COCO keypoint names for reference
export const COCO_KEYPOINTS = [
  'nose', // 0
  'left_eye', // 1
  'right_eye', // 2
  'left_ear', // 3
  'right_ear', // 4
  'left_shoulder', // 5
  'right_shoulder', // 6
  'left_elbow', // 7
  'right_elbow', // 8
  'left_wrist', // 9
  'right_wrist', // 10
  'left_hip', // 11
  'right_hip', // 12
  'left_knee', // 13
  'right_knee', // 14
  'left_ankle', // 15
  'right_ankle', // 16
];

// Standard bone connections for rendering keypoint skeleton
export const SKELETON_CONNECTIONS: [number, number][] = [
  [0, 1], [0, 2], [1, 3], [2, 4], // Head
  [5, 6], // Shoulders
  [5, 7], [7, 9], // Left arm
  [6, 8], [8, 10], // Right arm
  [5, 11], [6, 12], [11, 12], // Torso
  [11, 13], [13, 15], // Left leg
  [12, 14], [14, 16], // Right leg
];
