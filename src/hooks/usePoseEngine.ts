import { useState, useEffect, useCallback, useMemo } from 'react';
import { PoseTemplate, VibeCategory, PoseDifficulty, NormalizedKeypoint, LiveKeypoint } from '../types/types';
import { suggestPoses, updatePoseHistory } from '../engine/poseMatcher';
import { calculatePoseSimilarity, normalizeLiveKeypoints } from '../utils/keypointUtils';

export function usePoseEngine(
  activeVibe: VibeCategory,
  liveKeypoints: LiveKeypoint[] | null,
  isPersonDetected: boolean,
  boundingBox: any | null,
  preferredTags: string[] = []
) {
  const [preferredDifficulty, setPreferredDifficulty] = useState<PoseDifficulty>('easy');
  const [suggestedPoses, setSuggestedPoses] = useState<PoseTemplate[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [recentPoseIds, setRecentPoseIds] = useState<string[]>([]);
  const [alignmentScore, setAlignmentScore] = useState(0);

  // 1. Regenerate suggested list when vibe or difficulty changes
  useEffect(() => {
    const suggestions = suggestPoses(activeVibe, recentPoseIds, preferredDifficulty, preferredTags);
    setSuggestedPoses(suggestions);
    setCurrentIndex(0); // reset to top scoring pose
    
    // Add top suggested pose to history to ensure freshness in subsequent runs
    if (suggestions.length > 0) {
      setRecentPoseIds((prev) => updatePoseHistory(prev, suggestions[0].id));
    }
  }, [activeVibe, preferredDifficulty, preferredTags]);

  // Current suggested pose template
  const currentPose = useMemo<PoseTemplate | null>(() => {
    if (suggestedPoses.length === 0) return null;
    return suggestedPoses[currentIndex % suggestedPoses.length];
  }, [suggestedPoses, currentIndex]);

  // 2. Real-time Pose Alignment Match Scoring
  useEffect(() => {
    if (!isPersonDetected || !liveKeypoints || !boundingBox || !currentPose) {
      setAlignmentScore(0);
      return;
    }

    // Normalize live keypoints using the active bounding box
    const liveNormalized = normalizeLiveKeypoints(liveKeypoints, boundingBox);
    
    // Calculate live similarity against suggested pose keypoints
    const score = calculatePoseSimilarity(liveNormalized, currentPose.keypoints);
    setAlignmentScore(score);
  }, [liveKeypoints, isPersonDetected, boundingBox, currentPose]);

  // 3. Cycle suggestions (swipe/shuffle control)
  const cycleNextPose = useCallback(() => {
    if (suggestedPoses.length <= 1) return;
    
    const nextIdx = (currentIndex + 1) % suggestedPoses.length;
    setCurrentIndex(nextIdx);
    
    // Update freshness history
    const nextPose = suggestedPoses[nextIdx];
    if (nextPose) {
      setRecentPoseIds((prev) => updatePoseHistory(prev, nextPose.id));
    }
  }, [suggestedPoses, currentIndex]);

  const cyclePrevPose = useCallback(() => {
    if (suggestedPoses.length <= 1) return;
    
    const prevIdx = (currentIndex - 1 + suggestedPoses.length) % suggestedPoses.length;
    setCurrentIndex(prevIdx);
  }, [suggestedPoses, currentIndex]);

  const updatePreferredDifficulty = useCallback((diff: PoseDifficulty) => {
    setPreferredDifficulty(diff);
  }, []);

  return {
    currentPose,
    suggestedPoses,
    alignmentScore,
    preferredDifficulty,
    cycleNextPose,
    cyclePrevPose,
    updatePreferredDifficulty,
  };
}
