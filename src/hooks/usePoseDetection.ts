import { useCallback, useState } from 'react';
import { usePoseEstimation } from 'react-native-executorch';
import { runOnJS, useSharedValue } from 'react-native-reanimated';
import { KEYPOINT_CONFIDENCE_THRESHOLD, POSE_MODEL } from '../engine/poseDetection';
import { COCO_KEYPOINTS } from '../utils/constants';
import { BoundingBox, LiveKeypoint } from '../types/types';
import { calculateBoundingBox, smoothBoundingBox } from '../utils/keypointUtils';

export function usePoseDetection() {
  const [isPersonDetected, setIsPersonDetected] = useState(false);
  const [personBoundingBox, setPersonBoundingBox] = useState<BoundingBox | null>(null);
  const [liveKeypoints, setLiveKeypoints] = useState<LiveKeypoint[] | null>(null);

  // Use a shared value to compute smooth bounding box transitions quickly
  const currentBBoxShared = useSharedValue<BoundingBox | null>(null);

  // Initialize Software Mansion ExecuTorch Pose Estimation Hook
  const { runOnFrame, isReady, error, downloadProgress } = usePoseEstimation({
    model: POSE_MODEL,
  });

  // JS callback to update React states smoothly
  const updatePoseStatesJS = useCallback((
    detected: boolean,
    keypoints: LiveKeypoint[] | null,
    newBBox: BoundingBox | null
  ) => {
    setIsPersonDetected(detected);
    setLiveKeypoints(keypoints);
    setPersonBoundingBox(newBBox);
  }, []);

  // Frame processor worklet adapter
  const processFrame = useCallback((frame: any, isFrontCamera: boolean) => {
    'worklet';
    if (!isReady || !runOnFrame) return;

    try {
      let poseResult = runOnFrame(frame, isFrontCamera);

      if (isFrontCamera && (!poseResult || (Array.isArray(poseResult) && poseResult.length === 0))) {
        poseResult = runOnFrame(frame, false);
      }

      if (poseResult) {
        let person: any = null;

        if (Array.isArray(poseResult)) {
          person = poseResult.length > 0 ? poseResult[0] : null;
        } else if ((poseResult as any).keypoints) {
          person = (poseResult as any).keypoints;
        } else {
          person = poseResult;
        }

        if (!person) {
          currentBBoxShared.value = null;
          runOnJS(updatePoseStatesJS)(false, null, null);
          return;
        }

        let keypoints: LiveKeypoint[] = [];

        if (Array.isArray(person)) {
          keypoints = person.map((kp: any, index: number) => {
            const name = kp?.name || COCO_KEYPOINTS[index] || `${index}`;
            const score = kp?.score ?? kp?.confidence ?? (kp ? 1.0 : 0.0);
            return {
              name,
              x: kp?.x ?? -1,
              y: kp?.y ?? -1,
              score,
            };
          });
        } else {
          keypoints = Object.keys(person).map((name) => {
            const kp = (person as any)[name];
            const score = kp?.score ?? kp?.confidence ?? (kp ? 1.0 : 0.0);
            return {
              name,
              x: kp ? kp.x : -1,
              y: kp ? kp.y : -1,
              score,
            };
          });
        }

        const detectionThreshold = Math.max(0.2, KEYPOINT_CONFIDENCE_THRESHOLD - 0.1);
        const isDetected = keypoints.filter(k => k.score >= detectionThreshold).length >= 5; // e.g. at least 5 joints


        let newBBox: BoundingBox | null = null;
        if (isDetected) {
          const rawBBox = calculateBoundingBox(keypoints, detectionThreshold);
          if (rawBBox) {
            // Apply EMA smoothing to the bounding box to eliminate native jitter
            const smoothed = smoothBoundingBox(rawBBox, currentBBoxShared.value, 0.25);
            currentBBoxShared.value = smoothed;
            newBBox = smoothed;
          }
        } else {
          currentBBoxShared.value = null;
        }

        runOnJS(updatePoseStatesJS)(isDetected, keypoints, newBBox);
      } else {
        currentBBoxShared.value = null;
        runOnJS(updatePoseStatesJS)(false, null, null);
      }
    } catch (e) {
      // Avoid printing errors inside high-fps worklets to prevent freezing, just log occasionally
      currentBBoxShared.value = null;
      runOnJS(updatePoseStatesJS)(false, null, null);
    }
  }, [isReady, runOnFrame, updatePoseStatesJS]);

  return {
    processFrame,
    isReady,
    error,
    downloadProgress,
    isPersonDetected,
    personBoundingBox,
    liveKeypoints,
  };
}
