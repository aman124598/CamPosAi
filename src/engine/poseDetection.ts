import { Platform } from 'react-native';

type InitExecutorch = (options: { resourceFetcher?: unknown }) => void;

let initExecutorch: InitExecutorch | null = null;
let ExpoResourceFetcher: unknown = null;
let ET: Record<string, unknown> = {};

if (Platform.OS !== 'web') {
  try {
    // Lazy-require native-only modules to avoid SSR crashes on web.
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const executorch = require('react-native-executorch');
    initExecutorch = executorch.initExecutorch as InitExecutorch;
    ET = executorch as Record<string, unknown>;

    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const fetcher = require('react-native-executorch-expo-resource-fetcher');
    ExpoResourceFetcher = fetcher.ExpoResourceFetcher as unknown;
  } catch (error) {
    console.warn('ExecuTorch native modules unavailable:', error);
  }
}

// Initialize ExecuTorch with the Expo-specific resource fetcher
export const initializePoseCraftML = () => {
  if (!initExecutorch) return;

  try {
    initExecutorch({
      resourceFetcher: ExpoResourceFetcher || undefined,
    });
    console.log('PoseCraft ExecuTorch initialized successfully.');
  } catch (error) {
    console.error('Failed to initialize ExecuTorch:', error);
  }
};

// Export YOLO26N_POSE from the package, or default to a standard placeholder
export const POSE_MODEL = (ET as any).YOLO26N_POSE || 'yolo26n_pose';
export const KEYPOINT_CONFIDENCE_THRESHOLD = 0.35;
export const DETECTED_PERSON_MIN_SCORE = 0.4;
