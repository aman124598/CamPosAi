import { PoseTemplate, VibeCategory, PoseDifficulty } from '../types/types';
import { POSE_LIBRARY } from '../data/poseLibrary';

// Scoring configuration weights
const WEIGHTS = {
  VIBE: 40,
  DIFFICULTY: 30,
  FRESHNESS: 20,
  VARIETY: 10,
  TAG_MATCH: 12,
};

// Map related vibes to allow smart fallbacks
const RELATED_VIBES: { [key in VibeCategory]?: VibeCategory[] } = {
  nature: ['beach', 'portrait', 'fun'],
  beach: ['nature', 'fun'],
  urban: ['dramatic', 'portrait', 'indoor'],
  indoor: ['portrait', 'cozy', 'urban'] as any,
  dramatic: ['urban', 'portrait'],
  fun: ['beach', 'nature'],
  portrait: ['indoor', 'urban', 'nature'],
  couple: ['fun', 'portrait', 'indoor']
};

/**
 * Suggests and ranks top poses based on active vibe, history, and preferred difficulty
 */
export function suggestPoses(
  activeVibe: VibeCategory,
  recentPoseIds: string[],
  preferredDifficulty: PoseDifficulty = 'easy',
  preferredTags: string[] = []
): PoseTemplate[] {
  // Score every pose in the library
  const scoredPoses = POSE_LIBRARY.map((pose) => {
    let vibeScore = 0;
    let difficultyScore = 0;
    let freshnessScore = 0;
    let varietyScore = Math.random() * WEIGHTS.VARIETY; // 0 to 10 points random
    let tagScore = 0;

    // 1. Vibe Match (40 points max)
    if (pose.category === activeVibe) {
      vibeScore = WEIGHTS.VIBE;
    } else {
      const related = RELATED_VIBES[activeVibe] || [];
      if (related.includes(pose.category)) {
        vibeScore = WEIGHTS.VIBE * 0.5; // Half points for related category
      }
    }

    // 2. Difficulty Preference Match (30 points max)
    if (pose.difficulty === preferredDifficulty) {
      difficultyScore = WEIGHTS.DIFFICULTY;
    } else {
      // 15 points if off by one difficulty tier
      const isOneTierOff = 
        (preferredDifficulty === 'medium' && (pose.difficulty === 'easy' || pose.difficulty === 'hard')) ||
        (preferredDifficulty === 'easy' && pose.difficulty === 'medium') ||
        (preferredDifficulty === 'hard' && pose.difficulty === 'medium');
      
      if (isOneTierOff) {
        difficultyScore = WEIGHTS.DIFFICULTY * 0.5;
      }
    }

    // 3. Freshness / History Penalization (20 points max)
    // If not in recent history, full 20 points.
    // If in history, penalize based on recency.
    const historyIndex = recentPoseIds.indexOf(pose.id);
    if (historyIndex === -1) {
      freshnessScore = WEIGHTS.FRESHNESS;
    } else {
      // Closer to front of recentPoseIds (index 0 is oldest, last index is newest)
      // We penalize newer history more heavily
      const historyLength = recentPoseIds.length;
      const ageFactor = historyIndex / historyLength; // 0.0 (oldest) to 1.0 (newest)
      freshnessScore = WEIGHTS.FRESHNESS * (1 - ageFactor) * 0.3; // heavily penalized
    }

    // 4. Tag affinity (12 points max)
    if (preferredTags.length > 0) {
      const matches = pose.tags.filter((tag) => preferredTags.includes(tag)).length;
      const normalized = Math.min(1, matches / Math.max(1, preferredTags.length));
      tagScore = WEIGHTS.TAG_MATCH * normalized;
    }

    const totalScore = vibeScore + difficultyScore + freshnessScore + varietyScore + tagScore;

    return {
      pose,
      score: totalScore,
    };
  });

  // Sort by score descending
  scoredPoses.sort((a, b) => b.score - a.score);

  // Return the actual pose templates
  return scoredPoses.map((sp) => sp.pose);
}

/**
 * Helper to update the pose history (acting as an LRU cache)
 */
export function updatePoseHistory(
  history: string[],
  newPoseId: string,
  maxSize: number = 10
): string[] {
  const filtered = history.filter((id) => id !== newPoseId);
  filtered.push(newPoseId);
  if (filtered.length > maxSize) {
    filtered.shift(); // remove oldest
  }
  return filtered;
}
