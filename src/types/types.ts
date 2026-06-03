export type VibeCategory =
  | 'urban'
  | 'nature'
  | 'beach'
  | 'portrait'
  | 'dramatic'
  | 'fun'
  | 'couple'
  | 'indoor'
  | 'auto';

export type PoseDifficulty = 'easy' | 'medium' | 'hard';

export interface NormalizedKeypoint {
  x: number; // 0.0 to 1.0 (normalized to bounding box or screen)
  y: number; // 0.0 to 1.0
  name: string; // 'nose', 'left_shoulder', etc.
}

export interface PoseTemplate {
  id: string;
  name: string;
  description: string;
  category: VibeCategory;
  tags: string[];
  difficulty: PoseDifficulty;
  keypoints: NormalizedKeypoint[];
  connections: [number, number][]; // Index pairs for bones (e.g. [5, 7] for left shoulder to left elbow)
  tips: string;
}

export interface LiveKeypoint {
  x: number;
  y: number;
  name: string;
  score: number; // confidence score (0.0 to 1.0)
}

export interface LivePose {
  keypoints: LiveKeypoint[];
  score: number; // overall detection confidence
}

export interface BoundingBox {
  xMin: number;
  yMin: number;
  xMax: number;
  yMax: number;
  width: number;
  height: number;
}

export interface SceneVibe {
  category: VibeCategory;
  confidence: number;
  dominantColor: string;
}

export interface PoseEngineState {
  currentPose: PoseTemplate | null;
  suggestedPoses: PoseTemplate[];
  activeVibe: VibeCategory;
  detectedVibe: VibeCategory;
  isPersonDetected: boolean;
  alignmentScore: number;
}
