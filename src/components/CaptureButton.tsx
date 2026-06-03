import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, Pressable } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withRepeat, withTiming, cancelAnimation, Easing } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { COLORS } from '../utils/constants';

interface CaptureButtonProps {
  onCapture: () => void;
  isPersonDetected: boolean;
  onTimerCountdown?: (secondsLeft: number) => void;
}

export function CaptureButton({
  onCapture,
  isPersonDetected,
  onTimerCountdown,
}: CaptureButtonProps) {
  const [countdown, setCountdown] = useState<number | null>(null);

  // Animated shared values
  const scale = useSharedValue(1);
  const ringRotation = useSharedValue(0);

  // Rotate outer ring continuously for a stunning active camera effect
  useEffect(() => {
    ringRotation.value = withRepeat(
      withTiming(360, { duration: 4000, easing: Easing.linear }),
      -1, // infinite
      false // do not reverse, continuous spin
    );
    return () => cancelAnimation(ringRotation);
  }, []);

  const handlePressIn = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    scale.value = withSpring(0.85, { damping: 10, stiffness: 200 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 12, stiffness: 150 });
  };

  const handlePress = () => {
    if (countdown !== null) {
      // Cancel active timer if clicked again
      setCountdown(null);
      if (onTimerCountdown) onTimerCountdown(0);
      return;
    }
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    onCapture();
  };

  const handleLongPress = () => {
    if (countdown !== null) return;

    // Start 3-second self-timer countdown
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    let timeLeft = 3;
    setCountdown(timeLeft);
    if (onTimerCountdown) onTimerCountdown(timeLeft);

    const timer = setInterval(() => {
      timeLeft -= 1;
      if (timeLeft <= 0) {
        clearInterval(timer);
        setCountdown(null);
        if (onTimerCountdown) onTimerCountdown(0);
        onCapture();
      } else {
        setCountdown(timeLeft);
        if (onTimerCountdown) onTimerCountdown(timeLeft);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
    }, 1000);
  };

  const animatedButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const animatedRingStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${ringRotation.value}deg` }],
  }));

  return (
    <View style={styles.wrapper}>
      {countdown !== null && (
        <View style={styles.countdownBubble}>
          <Text style={styles.countdownText}>{countdown}</Text>
        </View>
      )}

      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={handlePress}
        onLongPress={handleLongPress}
        delayLongPress={600}
        style={styles.buttonContainer}
      >
        <Animated.View style={[styles.outerRing, animatedRingStyle]}>
          {/* Neon rotating gradient visual ring */}
          <View style={styles.gradientRingPlaceholder} />
        </Animated.View>

        <Animated.View style={[styles.innerCircle, animatedButtonStyle]}>
          {/* Active status indicator at center */}
          <View
            style={[
              styles.statusIndicator,
              { backgroundColor: isPersonDetected ? COLORS.success : COLORS.grey }
            ]}
          />
        </Animated.View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  buttonContainer: {
    width: 78,
    height: 78,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerRing: {
    position: 'absolute',
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: 'transparent',
    borderTopColor: COLORS.accentCyan,
    borderBottomColor: COLORS.accentMagenta,
    borderLeftColor: COLORS.accentPurple,
    borderRightColor: COLORS.accentCyan,
    opacity: 0.9,
  },
  gradientRingPlaceholder: {
    flex: 1,
    borderRadius: 38,
  },
  innerCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 6,
  },
  statusIndicator: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.8)',
  },
  countdownBubble: {
    position: 'absolute',
    top: -55,
    backgroundColor: 'rgba(10, 14, 26, 0.85)',
    borderColor: COLORS.accentCyan,
    borderWidth: 1.5,
    borderRadius: 22,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.accentCyan,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 10,
  },
  countdownText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
});
