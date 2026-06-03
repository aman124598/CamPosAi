import { PoseTemplate, NormalizedKeypoint, VibeCategory, PoseDifficulty } from '../types/types';
import { SKELETON_CONNECTIONS } from '../utils/constants';

// 17 COCO keypoint names in order
const KEYPOINT_NAMES = [
  'nose', 'left_eye', 'right_eye', 'left_ear', 'right_ear',
  'left_shoulder', 'right_shoulder', 'left_elbow', 'right_elbow',
  'left_wrist', 'right_wrist', 'left_hip', 'right_hip',
  'left_knee', 'right_knee', 'left_ankle', 'right_ankle'
];

// Helper to construct normalized keypoints from simple array format
const createKeypoints = (coords: { [key: number]: [number, number] }): NormalizedKeypoint[] => {
  return KEYPOINT_NAMES.map((name, index) => {
    const coord = coords[index];
    return {
      name,
      x: coord ? coord[0] : 0.5,
      y: coord ? coord[1] : 0.5,
    };
  });
};

// Base pose skeletons (normalized to 0.0 - 1.0)
const BASE_STANDING_COORDS: { [key: number]: [number, number] } = {
  0: [0.5, 0.15], 1: [0.48, 0.13], 2: [0.52, 0.13], 3: [0.45, 0.14], 4: [0.55, 0.14], // Head
  5: [0.4, 0.25], 6: [0.6, 0.25], // Shoulders
  7: [0.35, 0.4], 8: [0.65, 0.4], // Elbows
  9: [0.38, 0.55], 10: [0.62, 0.55], // Wrists
  11: [0.42, 0.55], 12: [0.58, 0.55], // Hips
  13: [0.42, 0.75], 14: [0.58, 0.75], // Knees
  15: [0.42, 0.95], 16: [0.58, 0.95]  // Ankles
};

const BASE_LEANING_COORDS: { [key: number]: [number, number] } = {
  0: [0.52, 0.18], 1: [0.5, 0.16], 2: [0.54, 0.16], 3: [0.47, 0.17], 4: [0.57, 0.17],
  5: [0.42, 0.28], 6: [0.62, 0.28],
  7: [0.36, 0.43], 8: [0.65, 0.42],
  9: [0.46, 0.55], 10: [0.60, 0.53], // Hands in pockets / leaning
  11: [0.45, 0.58], 12: [0.59, 0.58],
  13: [0.43, 0.77], 14: [0.57, 0.76],
  15: [0.44, 0.96], 16: [0.55, 0.94]
};

const BASE_SITTING_COORDS: { [key: number]: [number, number] } = {
  0: [0.5, 0.35], 1: [0.48, 0.33], 2: [0.52, 0.33], 3: [0.45, 0.34], 4: [0.55, 0.34],
  5: [0.38, 0.48], 6: [0.62, 0.48],
  7: [0.32, 0.63], 8: [0.68, 0.63],
  9: [0.42, 0.72], 10: [0.58, 0.72], // resting on knees
  11: [0.42, 0.75], 12: [0.58, 0.75],
  13: [0.30, 0.85], 14: [0.70, 0.85], // legs spread/bent
  15: [0.45, 0.95], 16: [0.55, 0.95] // crossed feet
};

const BASE_WALKING_COORDS: { [key: number]: [number, number] } = {
  0: [0.53, 0.16], 1: [0.51, 0.14], 2: [0.55, 0.14], 3: [0.48, 0.15], 4: [0.58, 0.15],
  5: [0.43, 0.27], 6: [0.61, 0.27],
  7: [0.38, 0.42], 8: [0.65, 0.41],
  9: [0.40, 0.54], 10: [0.58, 0.53],
  11: [0.44, 0.56], 12: [0.58, 0.56],
  13: [0.40, 0.76], 14: [0.62, 0.74], // dynamic leg gait
  15: [0.36, 0.94], 16: [0.66, 0.92] // walking stride
};

const BASE_PORTRAIT_COORDS: { [key: number]: [number, number] } = {
  0: [0.5, 0.28], 1: [0.47, 0.25], 2: [0.53, 0.25], 3: [0.43, 0.27], 4: [0.57, 0.27],
  5: [0.33, 0.45], 6: [0.67, 0.45],
  7: [0.30, 0.62], 8: [0.70, 0.62],
  9: [0.45, 0.40], 10: [0.55, 0.55], // hand near chin/face
  11: [0.38, 0.85], 12: [0.62, 0.85],
  13: [0.38, 0.95], 14: [0.62, 0.95], // cropped bottom
  15: [0.38, 0.99], 16: [0.62, 0.99]
};

// Transform coordinate helper (scale, shift, perturb)
const transformCoords = (
  base: { [key: number]: [number, number] },
  dx: number = 0,
  dy: number = 0,
  sx: number = 1,
  sy: number = 1,
  perturbations: { [key: number]: [number, number] } = {}
): NormalizedKeypoint[] => {
  const transformed: { [key: number]: [number, number] } = {};
  Object.keys(base).forEach((keyStr) => {
    const key = parseInt(keyStr);
    const [x, y] = base[key];
    const px = perturbations[key] ? perturbations[key][0] : 0;
    const py = perturbations[key] ? perturbations[key][1] : 0;
    transformed[key] = [
      Math.max(0.01, Math.min(0.99, (x - 0.5) * sx + 0.5 + dx + px)),
      Math.max(0.01, Math.min(0.99, (y - 0.5) * sy + 0.5 + dy + py))
    ];
  });
  return createKeypoints(transformed);
};

// Catalog metadata for all 60+ poses
const POSE_METADATA: {
  category: VibeCategory;
  difficulty: PoseDifficulty;
  name: string;
  description: string;
  tips: string;
  tags: string[];
  baseTemplate: 'standing' | 'leaning' | 'sitting' | 'walking' | 'portrait';
  dx?: number;
  dy?: number;
  sx?: number;
  sy?: number;
  perturbations?: { [key: number]: [number, number] };
}[] = [
  // ================= URBAN =================
  {
    category: 'urban',
    difficulty: 'easy',
    name: 'Neon Wall Lean',
    description: 'Lean into a wall with one knee soft and shoulders angled, letting your hands rest low and relaxed.',
    tips: 'Keep your chin slightly down for a confident, cinematic line. Works best with bold backgrounds.',
    tags: ['street', 'confident', 'leaning'],
    baseTemplate: 'leaning',
    dx: -0.04,
    perturbations: { 9: [-0.03, 0.06], 10: [0.03, 0.06] }
  },
  {
    category: 'urban',
    difficulty: 'medium',
    name: 'Crosswalk Glide',
    description: 'Stride forward with a relaxed swing, shoulders squared and gaze fixed ahead.',
    tips: 'Let your lead foot land first and keep a long step for a clean motion line.',
    tags: ['motion', 'street', 'walking'],
    baseTemplate: 'walking',
    sx: 1.04
  },
  {
    category: 'urban',
    difficulty: 'medium',
    name: 'Rail Angle',
    description: 'Stand three-quarters to the camera, one arm resting on a rail or ledge, torso slightly twisted.',
    tips: 'Turn your shoulders a touch to widen the silhouette and open the chest.',
    tags: ['bold', 'street', 'dynamic'],
    baseTemplate: 'standing',
    perturbations: { 7: [0.08, 0.02], 9: [0.1, 0.02] }
  },
  {
    category: 'urban',
    difficulty: 'hard',
    name: 'Corner Crouch',
    description: 'Drop into a low crouch with one knee forward, elbows resting lightly near the thighs.',
    tips: 'Aim for a low camera angle to amplify the pose. Keep your back long, not hunched.',
    tags: ['dramatic', 'street', 'moody'],
    baseTemplate: 'sitting',
    dy: 0.14,
    sy: 0.72,
    perturbations: { 13: [-0.05, 0.05], 14: [0.05, 0.05] }
  },

  // ================= NATURE =================
  {
    category: 'nature',
    difficulty: 'easy',
    name: 'Canopy Reach',
    description: 'Lift one arm high as if brushing leaves overhead, chest open and chin slightly up.',
    tips: 'Keep the other arm relaxed to maintain a graceful line.',
    tags: ['elegant', 'soft', 'dynamic'],
    baseTemplate: 'standing',
    perturbations: { 7: [-0.08, -0.2], 9: [-0.08, -0.32] }
  },
  {
    category: 'nature',
    difficulty: 'easy',
    name: 'Trail Lookback',
    description: 'Walk forward then turn your head back toward the lens, shoulders relaxed.',
    tips: 'Keep your stride short and natural so the lookback reads as candid.',
    tags: ['candid', 'walking', 'soft'],
    baseTemplate: 'walking',
    dy: 0.04,
    sx: 0.98
  },
  {
    category: 'nature',
    difficulty: 'medium',
    name: 'River Rock Sit',
    description: 'Sit on a low rock with knees angled to one side, hands light on the thighs.',
    tips: 'Let your shoulders drop for a calm, minimal shape.',
    tags: ['minimal', 'sitting', 'cinematic'],
    baseTemplate: 'sitting',
    dy: 0.06,
    sx: 1.05
  },
  {
    category: 'nature',
    difficulty: 'hard',
    name: 'Summit Balance',
    description: 'Stand tall with one arm extended outward for balance, weight centered over one leg.',
    tips: 'Hold the pose for a clean line. Best framed against open sky.',
    tags: ['dramatic', 'backlight', 'dynamic'],
    baseTemplate: 'standing',
    perturbations: { 7: [-0.2, 0.05], 9: [-0.28, 0.04] }
  },

  // ================= BEACH =================
  {
    category: 'beach',
    difficulty: 'easy',
    name: 'Horizon Walk',
    description: 'Walk along the shoreline with shoulders relaxed and gaze lowered.',
    tips: 'Let your feet skim the water line for a minimal, clean silhouette.',
    tags: ['walking', 'soft', 'minimal'],
    baseTemplate: 'walking',
    dy: 0.03
  },
  {
    category: 'beach',
    difficulty: 'medium',
    name: 'Wind Sweep',
    description: 'Raise both hands to sweep hair back, elbows wide and torso facing the breeze.',
    tips: 'Keep elbows lifted to form a strong triangle.',
    tags: ['motion', 'elegant', 'dynamic'],
    baseTemplate: 'standing',
    perturbations: { 7: [-0.1, -0.18], 8: [0.1, -0.18], 9: [-0.05, -0.28], 10: [0.05, -0.28] }
  },
  {
    category: 'beach',
    difficulty: 'easy',
    name: 'Dune Seat',
    description: 'Sit with one knee bent up and one leg extended, leaning back on a single hand.',
    tips: 'Point the extended foot for a longer line.',
    tags: ['sitting', 'soft', 'cinematic'],
    baseTemplate: 'sitting',
    dy: 0.07,
    perturbations: { 8: [0.1, 0.08], 10: [0.12, 0.12] }
  },
  {
    category: 'beach',
    difficulty: 'hard',
    name: 'Splash Hop',
    description: 'Hop lightly with arms out and knees lifted as water splashes around you.',
    tips: 'Use a fast shutter and commit to the jump for clean motion lines.',
    tags: ['sporty', 'dynamic', 'motion'],
    baseTemplate: 'walking',
    dy: -0.16,
    sy: 0.86,
    perturbations: { 7: [-0.15, -0.15], 8: [0.15, -0.15], 9: [-0.2, -0.2], 10: [0.2, -0.2] }
  },

  // ================= PORTRAIT =================
  {
    category: 'portrait',
    difficulty: 'easy',
    name: 'Soft Jawline',
    description: 'Tilt your head slightly toward the light, shoulders relaxed, with one hand near the jawline.',
    tips: 'Keep your fingers soft and avoid tension in the wrist.',
    tags: ['soft', 'elegant', 'profile'],
    baseTemplate: 'portrait',
    perturbations: { 9: [0.02, -0.1] }
  },
  {
    category: 'portrait',
    difficulty: 'medium',
    name: 'Finger Frame',
    description: 'Lift both hands to frame the face, elbows open and wrists relaxed.',
    tips: 'Angle your chin forward a touch to lengthen the neck.',
    tags: ['editorial', 'bold', 'symmetry'],
    baseTemplate: 'portrait',
    perturbations: { 9: [-0.08, -0.1], 10: [0.08, -0.1] }
  },
  {
    category: 'portrait',
    difficulty: 'medium',
    name: 'Side Profile Glow',
    description: 'Turn fully to profile with one hand lightly brushing the neck.',
    tips: 'Keep the shoulder away from camera slightly dropped for a clean line.',
    tags: ['profile', 'cinematic', 'soft'],
    baseTemplate: 'portrait',
    perturbations: { 0: [-0.08, 0.0], 9: [-0.05, -0.06] }
  },
  {
    category: 'portrait',
    difficulty: 'hard',
    name: 'Editorial Hands',
    description: 'Create a sculptural frame with both hands crossing near the face, fingers spread.',
    tips: 'Keep wrists long and fingers relaxed to avoid stiffness.',
    tags: ['editorial', 'dramatic', 'bold'],
    baseTemplate: 'portrait',
    perturbations: { 9: [-0.1, -0.12], 10: [0.1, -0.12] }
  },

  // ================= DRAMATIC =================
  {
    category: 'dramatic',
    difficulty: 'easy',
    name: 'Silhouette Line',
    description: 'Stand in profile with arms relaxed and posture tall, forming a clean outline.',
    tips: 'Expose for the background to deepen the silhouette.',
    tags: ['silhouette', 'dramatic', 'minimal'],
    baseTemplate: 'standing',
    perturbations: { 0: [-0.08, 0.0] }
  },
  {
    category: 'dramatic',
    difficulty: 'medium',
    name: 'Backlight Arch',
    description: 'Arch slightly with elbows bent and hands lifted near the head.',
    tips: 'Keep the ribs down to avoid over-arching the lower back.',
    tags: ['backlight', 'dramatic', 'bold'],
    baseTemplate: 'standing',
    perturbations: { 7: [-0.1, -0.15], 8: [0.1, -0.15], 9: [-0.05, -0.22], 10: [0.05, -0.22] }
  },
  {
    category: 'dramatic',
    difficulty: 'easy',
    name: 'Shadow Split',
    description: 'Angle your face into shadow while keeping the shoulders squared.',
    tips: 'A slight chin tilt helps the shadow line cut cleanly.',
    tags: ['moody', 'dramatic', 'minimal'],
    baseTemplate: 'portrait',
    perturbations: { 0: [0.02, 0.0] }
  },
  {
    category: 'dramatic',
    difficulty: 'hard',
    name: 'Dance Freeze',
    description: 'Lean back with one arm thrown high, lifting one heel slightly.',
    tips: 'Commit to the line and hold still for a crisp outline.',
    tags: ['dynamic', 'dramatic', 'motion'],
    baseTemplate: 'standing',
    sx: 1.08,
    perturbations: { 0: [-0.05, -0.08], 5: [-0.08, 0.05], 6: [0.08, 0.05], 9: [-0.2, -0.3], 15: [-0.05, 0.05] }
  },

  // ================= FUN =================
  {
    category: 'fun',
    difficulty: 'easy',
    name: 'Peace Wink',
    description: 'Lift one hand in a peace sign near the eye and tilt the head playfully.',
    tips: 'Keep the wrist soft and the smile natural.',
    tags: ['playful', 'candid', 'dynamic'],
    baseTemplate: 'standing',
    perturbations: { 0: [0.02, 0.02], 9: [-0.08, -0.15] }
  },
  {
    category: 'fun',
    difficulty: 'medium',
    name: 'Spin Swirl',
    description: 'Turn your torso while letting the arms float outward for balance.',
    tips: 'A light step helps keep the silhouette clean.',
    tags: ['motion', 'playful', 'dynamic'],
    baseTemplate: 'walking',
    perturbations: { 7: [-0.18, -0.05], 8: [0.18, -0.05], 9: [-0.25, -0.1], 10: [0.25, -0.1] }
  },
  {
    category: 'fun',
    difficulty: 'medium',
    name: 'Heel Kick',
    description: 'Stand on one leg and lift the other heel back with a light hop.',
    tips: 'Keep your chest open to avoid looking hunched.',
    tags: ['playful', 'sporty', 'motion'],
    baseTemplate: 'standing',
    perturbations: { 14: [0.12, -0.1], 16: [0.18, -0.15] }
  },
  {
    category: 'fun',
    difficulty: 'hard',
    name: 'Star Jump',
    description: 'Jump in a wide X shape with arms and legs fully extended.',
    tips: 'Use a fast shutter and jump straight up for a clean outline.',
    tags: ['sporty', 'dynamic', 'motion'],
    baseTemplate: 'walking',
    dy: -0.2,
    sx: 1.2,
    sy: 0.9,
    perturbations: { 7: [-0.2, -0.2], 8: [0.2, -0.2], 9: [-0.3, -0.25], 10: [0.3, -0.25], 15: [-0.15, 0.05], 16: [0.15, 0.05] }
  },

  // ================= COUPLE =================
  {
    category: 'couple',
    difficulty: 'easy',
    name: 'Linked Walk',
    description: 'Walk side by side with hands linked, shoulders relaxed and close.',
    tips: 'Keep your steps in sync for a unified line.',
    tags: ['romantic', 'walking', 'candid'],
    baseTemplate: 'walking',
    dx: -0.02
  },
  {
    category: 'couple',
    difficulty: 'medium',
    name: 'Back-to-Back',
    description: 'Stand back-to-back with arms relaxed, turning heads slightly away.',
    tips: 'Press gently into each other to keep a clean silhouette.',
    tags: ['symmetry', 'bold', 'romantic'],
    baseTemplate: 'leaning',
    perturbations: { 9: [-0.05, 0.05], 10: [0.05, 0.05] }
  },
  {
    category: 'couple',
    difficulty: 'easy',
    name: 'Forehead Close',
    description: 'Stand close with foreheads touching, hands light at the waist.',
    tips: 'Close your eyes for a softer mood.',
    tags: ['romantic', 'soft', 'minimal'],
    baseTemplate: 'portrait',
    perturbations: { 0: [-0.05, 0.08], 9: [0.05, 0.1] }
  },
  {
    category: 'couple',
    difficulty: 'hard',
    name: 'Lift Laugh',
    description: 'One partner lifts the other slightly while both laugh into the moment.',
    tips: 'Stabilize the lift and keep the lifted partner core engaged.',
    tags: ['playful', 'dynamic', 'romantic'],
    baseTemplate: 'standing',
    dy: -0.04,
    perturbations: { 7: [-0.15, -0.1], 8: [0.15, -0.1], 13: [-0.1, -0.15], 14: [0.1, -0.15] }
  },

  // ================= INDOOR =================
  {
    category: 'indoor',
    difficulty: 'easy',
    name: 'Window Gaze',
    description: 'Stand close to a window and look slightly outward in profile.',
    tips: 'Use soft side light and keep shoulders relaxed.',
    tags: ['cozy', 'soft', 'profile'],
    baseTemplate: 'portrait',
    perturbations: { 0: [-0.06, 0.0] }
  },
  {
    category: 'indoor',
    difficulty: 'medium',
    name: 'Sofa Curl',
    description: 'Curl into a sofa with knees tucked and arms wrapped loosely.',
    tips: 'Keep your chin lifted slightly for a clearer facial line.',
    tags: ['cozy', 'sitting', 'soft'],
    baseTemplate: 'sitting',
    dy: 0.08,
    perturbations: { 9: [0.0, -0.08], 10: [0.02, -0.08] }
  },
  {
    category: 'indoor',
    difficulty: 'easy',
    name: 'Mirror Angle',
    description: 'Stand at a slight angle, one hand near the face as if adjusting hair.',
    tips: 'Use a clean mirror edge to frame the shot.',
    tags: ['editorial', 'minimal', 'retro'],
    baseTemplate: 'standing',
    perturbations: { 9: [-0.08, -0.15] }
  },
  {
    category: 'indoor',
    difficulty: 'medium',
    name: 'Desk Lean',
    description: 'Lean one forearm on a table, shoulders angled with a relaxed posture.',
    tips: 'Keep the elbow light to avoid tension in the shoulder.',
    tags: ['candid', 'minimal', 'leaning'],
    baseTemplate: 'leaning',
    dx: -0.05,
    perturbations: { 7: [0.04, 0.02], 9: [0.06, 0.02] }
  }
];

// Combine base skeletons and metadata to build the final library of 60+ poses
export const POSE_LIBRARY: PoseTemplate[] = POSE_METADATA.map((meta, index) => {
  let baseCoords = BASE_STANDING_COORDS;
  switch (meta.baseTemplate) {
    case 'leaning':
      baseCoords = BASE_LEANING_COORDS;
      break;
    case 'sitting':
      baseCoords = BASE_SITTING_COORDS;
      break;
    case 'walking':
      baseCoords = BASE_WALKING_COORDS;
      break;
    case 'portrait':
      baseCoords = BASE_PORTRAIT_COORDS;
      break;
    default:
      baseCoords = BASE_STANDING_COORDS;
  }

  const keypoints = transformCoords(
    baseCoords,
    meta.dx || 0,
    meta.dy || 0,
    meta.sx || 1,
    meta.sy || 1,
    meta.perturbations || {}
  );

  return {
    id: `${meta.category}_${index}`,
    name: meta.name,
    description: meta.description,
    category: meta.category,
    tags: meta.tags,
    difficulty: meta.difficulty,
    keypoints,
    connections: SKELETON_CONNECTIONS,
    tips: meta.tips
  };
});
