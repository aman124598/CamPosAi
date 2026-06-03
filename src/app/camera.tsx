import * as Haptics from 'expo-haptics';
import * as MediaLibrary from 'expo-media-library';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Directions, Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { Camera, CameraRef, useCameraDevice, useFrameOutput, usePhotoOutput } from 'react-native-vision-camera';

import { usePoseDetection } from '../hooks/usePoseDetection';
import { usePoseEngine } from '../hooks/usePoseEngine';
import { useSceneAnalysis } from '../hooks/useSceneAnalysis';

import { CaptureButton } from '../components/CaptureButton';
import { PersonDetectedBadge } from '../components/PersonDetectedBadge';
import { PoseInfoCard } from '../components/PoseInfoCard';
import { PoseOverlay } from '../components/PoseOverlay';
import { ShuffleButton } from '../components/ShuffleButton';
import { VibePicker } from '../components/VibePicker';
import { COLORS } from '../utils/constants';

export default function CameraScreen() {
  const router = useRouter();
  const cameraRef = useRef<CameraRef>(null);
  const [cameraPosition, setCameraPosition] = useState<'back' | 'front'>('back');
  const device = useCameraDevice(cameraPosition);

  // Overlay state visibility toggle
  const [showOverlay, setShowOverlay] = useState(true);
  const [timerSeconds, setTimerSeconds] = useState(0);

  const { width: screenWidth } = useWindowDimensions();

  // Screen flash effect animation value
  const flashOpacity = useSharedValue(0);

  // 1. On-device ExecuTorch Pose Detection Hook
  const {
    processFrame,
    isReady: isModelReady,
    isPersonDetected,
    personBoundingBox,
    liveKeypoints,
  } = usePoseDetection();

  // 2. Periodic Scene/Vibe Analysis Hook
  const {
    activeVibe,
    detectedVibe,
    dominantColor,
    isAnalyzing: isAnalyzingScene,
    isAutoMode,
    poseHintTags,
    selectVibeManually,
  } = useSceneAnalysis(cameraRef, undefined, showOverlay);

  // 3. Pose Suggestion Matcher State Machine Hook
  const {
    currentPose,
    alignmentScore,
    preferredDifficulty,
    cycleNextPose,
    cyclePrevPose,
    updatePreferredDifficulty,
  } = usePoseEngine(activeVibe, liveKeypoints, isPersonDetected, personBoundingBox, poseHintTags);

  const photoOutput = usePhotoOutput();

  // Create real-time frame output
  const frameOutput = useFrameOutput({
    onFrame: (frame) => {
      'worklet';
      processFrame(frame, cameraPosition === 'front');
    }
  });

  const handleCapture = async () => {
    if (!cameraRef.current) return;

    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      // Trigger flash overlay animation for camera shutter experience
      flashOpacity.value = withSequence(
        withTiming(0.85, { duration: 80 }),
        withTiming(0, { duration: 180 })
      );

      const photo = await photoOutput.capturePhoto({
        flashMode: 'off',
        //  enableShutterSound: true,
      }, {});

      if (photo) {
        const path = await photo.saveToTemporaryFileAsync();
        // Save the captured file to user photo gallery
        await MediaLibrary.saveToLibraryAsync(path);
        console.log('Saved photo successfully:', path);
        photo.dispose();
      }
    } catch (e) {
      console.error('Failed to capture photo:', e);
    }
  };

  // Switch camera front/back
  const handleFlipCamera = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setCameraPosition((prev) => (prev === 'back' ? 'front' : 'back'));
  };

  // Swipe gesture configuration to cycle poses
  const flingLeft = Gesture.Fling().direction(Directions.LEFT).onEnd(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    cycleNextPose();
  });

  const flingRight = Gesture.Fling().direction(Directions.RIGHT).onEnd(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    cyclePrevPose();
  });

  const nativeGesture = Gesture.Native();
  const swipeGesture = Gesture.Simultaneous(flingLeft, flingRight, nativeGesture);

  // Animated styles for camera shutter flash
  const animatedFlashStyle = useAnimatedStyle(() => ({
    opacity: flashOpacity.value,
  }));

  if (!device) {
    // Beautiful mock camera layout when running inside emulators lacking camera drivers
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>PoseCraft Camera Emulator</Text>
        <Text style={styles.errorSub}>Camera hardware could not be initialized. Showing layout simulation.</Text>

        {/* Skeleton canvas simulated preview */}
        <View style={styles.mockCameraPreview}>
          {showOverlay && isPersonDetected && (
            <PoseOverlay
              pose={currentPose}
              boundingBox={personBoundingBox}
              isPersonDetected={isPersonDetected}
              alignmentScore={alignmentScore}
            />
          )}
        </View>

        {/* Real-time details */}
        <View style={styles.mockControlsWrapper}>
          <PoseInfoCard
            pose={currentPose}
            alignmentScore={alignmentScore}
            isPersonDetected={isPersonDetected}
          />
          <Pressable
            onPress={() => router.replace('/')}
            style={styles.backBtn}
          >
            <Text style={styles.backBtnText}>Reset Onboarding</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={styles.container}>
      <GestureDetector gesture={swipeGesture}>
        <View style={styles.cameraWrapper}>
          {/* CAMERA SHUTTER WHITE FLASH OVERLAY */}
          <Animated.View style={[styles.shutterFlash, animatedFlashStyle]} />

          {/* EDGE-TO-EDGE PREVIEW */}
          <Camera
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            device={device}
            isActive={true}
            outputs={[frameOutput, photoOutput]}
          />

          {/* REAL-TIME AI GLOWING OVERLAY SKELETON */}
          {showOverlay && isPersonDetected && (
            <PoseOverlay
              pose={currentPose}
              boundingBox={personBoundingBox}
              isPersonDetected={isPersonDetected}
              alignmentScore={alignmentScore}
            />
          )}

          {/* ABSOLUTE FLOATING CONTROL INTERFACES */}
          <SafeAreaView style={styles.overlaySafeArea}>
            {/* TOP ACTIONS BAR */}
            <View style={styles.topBar}>
              <TouchableOpacity
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.push('/gallery');
                }}
                style={styles.circleBtn}
              >
                <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
                  <Path
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-5-7h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                    stroke="#FFFFFF"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
              </TouchableOpacity>

              <View style={styles.autoVibeBadge}>
                <Text style={styles.autoVibeText}>
                  {isAutoMode ? '✨ Auto-Detecting' : '👤 Manual Vibe'}
                </Text>
              </View>

              <PersonDetectedBadge
                isReady={isModelReady}
                isPersonDetected={isPersonDetected}
              />
            </View>

            {/* MAIN BOTTOM GRAPHIC HUD */}
            <View style={styles.bottomHud}>

              {/* Floating suggested pose card */}
              <View style={styles.infoCardWrapper}>
                <PoseInfoCard
                  pose={currentPose}
                  alignmentScore={alignmentScore}
                  isPersonDetected={isPersonDetected}
                />
              </View>

              {/* Horizontal vibe chips scroller */}
              <VibePicker
                activeVibe={activeVibe}
                isAutoMode={isAutoMode}
                detectedVibe={detectedVibe}
                onSelectVibe={selectVibeManually}
              />

              {/* Shutter / shuffle controls */}
              <View style={styles.controlsBar}>
                <TouchableOpacity
                  onPress={handleFlipCamera}
                  style={styles.circleBtn}
                >
                  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0118.88-3.38l.62.88M22 12.5a10 10 0 01-18.88 3.38l-.62-.88"
                      stroke="#FFFFFF"
                      strokeWidth={2.2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </Svg>
                </TouchableOpacity>

                <CaptureButton
                  onCapture={handleCapture}
                  isPersonDetected={isPersonDetected}
                  onTimerCountdown={setTimerSeconds}
                />

                <ShuffleButton onPress={cycleNextPose} />
              </View>
            </View>
          </SafeAreaView>
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  cameraWrapper: {
    flex: 1,
    position: 'relative',
  },
  shutterFlash: {
    ...(StyleSheet.absoluteFill as any),
    backgroundColor: '#FFFFFF',
    zIndex: 99,
    pointerEvents: 'none',
  },
  overlaySafeArea: {
    ...(StyleSheet.absoluteFill as any),
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    width: '100%',
    paddingTop: 8,
  },
  autoVibeBadge: {
    backgroundColor: 'rgba(10, 14, 26, 0.75)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
  },
  autoVibeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.accentCyan,
  },
  bottomHud: {
    width: '100%',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 8,
  },
  infoCardWrapper: {
    marginBottom: 8,
  },
  controlsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    width: '100%',
    paddingHorizontal: 32,
    marginTop: 4,
  },
  circleBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.bgCard,
    borderColor: COLORS.borderLight,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Error fallback layout styling
  errorContainer: {
    flex: 1,
    backgroundColor: COLORS.bgPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  errorTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  errorSub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
  },
  mockCameraPreview: {
    width: '100%',
    height: '55%',
    borderRadius: 24,
    backgroundColor: '#0C111F',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    position: 'relative',
    overflow: 'hidden',
  },
  mockControlsWrapper: {
    width: '100%',
    alignItems: 'center',
    marginTop: 20,
    gap: 16,
  },
  backBtn: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  backBtnText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
});
