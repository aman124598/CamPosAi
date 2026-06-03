import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, Pressable, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { useSharedValue, useAnimatedStyle, withRepeat, withSequence, withTiming, withSpring } from 'react-native-reanimated';
import { useCameraPermission } from 'react-native-vision-camera';
import * as MediaLibrary from 'expo-media-library';
import * as Haptics from 'expo-haptics';
import Svg, { Path, Circle } from 'react-native-svg';
import { COLORS, LAYOUT } from '../utils/constants';

export default function OnboardingScreen() {
  const router = useRouter();
  const { hasPermission: hasCameraPermission, requestPermission: requestCameraPermission } = useCameraPermission();
  const [hasMediaPermission, setHasMediaPermission] = useState(false);

  const { width } = useWindowDimensions();

  // Animated values for visual micro-animations
  const logoScale = useSharedValue(0.9);
  const logoOpacity = useSharedValue(0);
  const textTranslateY = useSharedValue(30);
  const buttonScale = useSharedValue(1);

  // Check Media library permissions initially
  useEffect(() => {
    (async () => {
      const status = await MediaLibrary.getPermissionsAsync();
      setHasMediaPermission(status.granted);
    })();
  }, []);

  useEffect(() => {
    // Entrance animations
    logoScale.value = withSpring(1.0, { damping: 10, stiffness: 80 });
    logoOpacity.value = withTiming(1.0, { duration: 1000 });
    textTranslateY.value = withSpring(0, { damping: 12, stiffness: 100 });
  }, []);

  const logoAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.value }],
    opacity: logoOpacity.value,
  }));

  const textAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: textTranslateY.value }],
  }));

  const handleStart = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    buttonScale.value = withSequence(withTiming(0.9, { duration: 100 }), withTiming(1.0, { duration: 100 }));

    try {
      // 1. Request Camera permission
      if (!hasCameraPermission) {
        const granted = await requestCameraPermission();
        if (!granted) {
          console.warn('Camera permission denied.');
          return;
        }
      }

      // 2. Request Media Library permission
      if (!hasMediaPermission) {
        const status = await MediaLibrary.requestPermissionsAsync();
        if (!status.granted) {
          console.warn('Media Library permission denied.');
          return;
        }
        setHasMediaPermission(true);
      }

      // 3. Navigate to main camera screen
      router.replace('/camera');
    } catch (e) {
      console.error('Failed to resolve onboarding permissions:', e);
    }
  };

  return (
    <View style={styles.container}>
      {/* Visual background gradient accents */}
      <View style={[styles.gradientAccent, { backgroundColor: COLORS.accentMagenta, top: -50, right: -50 }]} />
      <View style={[styles.gradientAccent, { backgroundColor: COLORS.accentPurple, bottom: -100, left: -100 }]} />

      <View style={styles.content}>
        {/* Animated Brand Logo Vector Icon */}
        <Animated.View style={[styles.logoContainer, logoAnimatedStyle]}>
          <Svg width={180} height={180} viewBox="0 0 100 100" fill="none">
            {[
              <Circle key="frame-outer" cx={50} cy={50} r={46} stroke={COLORS.accentCyan} strokeWidth={2} opacity={0.3} />,
              <Circle key="frame-inner" cx={50} cy={50} r={46} stroke={COLORS.accentCyan} strokeWidth={1} />,
              <Circle key="head" cx={50} cy={22} r={7} fill="#FFFFFF" />,
              <Path
                key="skeleton"
                d="M50 29v18M50 35H32m18 0h18M32 35l-4 15M68 35l4 15M50 47L36 68m14-21l14 21"
                stroke="#FFFFFF"
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
              />,
              <Circle key="joint-head" cx={50} cy={22} r={3} fill={COLORS.accentCyan} />,
              <Circle key="joint-left" cx={32} cy={35} r={3.5} fill={COLORS.accentMagenta} />,
              <Circle key="joint-right" cx={68} cy={35} r={3.5} fill={COLORS.accentMagenta} />,
              <Circle key="joint-left-leg" cx={36} cy={68} r={3.5} fill={COLORS.accentCyan} />,
              <Circle key="joint-right-leg" cx={64} cy={68} r={3.5} fill={COLORS.accentCyan} />,
            ]}
          </Svg>
        </Animated.View>

        {/* Brand Text */}
        <Animated.View style={[styles.textContainer, textAnimatedStyle]}>
          <Text style={styles.title}>PoseCraft</Text>
          <Text style={styles.subtitle}>Strike the Perfect Pose ✨</Text>
          <Text style={styles.description}>
            The ultimate AI-powered suggestion camera. Detects your scene, overlays glowing neon pose guide silhouettes, and lets you capture breathtaking photos.
          </Text>
        </Animated.View>

        {/* CTA Button */}
        <Pressable
          onPress={handleStart}
          style={styles.ctaButton}
        >
          <Text style={styles.ctaButtonText}>Get Started</Text>
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
            {[
              <Path
                key="arrow"
                d="M5 12h14M12 5l7 7-7 7"
                stroke="#FFFFFF"
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
              />,
            ]}
          </Svg>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bgPrimary,
    position: 'relative',
    overflow: 'hidden',
  },
  gradientAccent: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    opacity: 0.25,
    filter: 'blur(75px)', // CSS blur standard
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 32,
    paddingTop: 100,
    paddingBottom: 64,
  },
  logoContainer: {
    width: 200,
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    alignItems: 'center',
    gap: 12,
  },
  title: {
    fontSize: 44,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -1,
  },
  subtitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.accentCyan,
  },
  description: {
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
    color: COLORS.textSecondary,
    paddingHorizontal: 12,
    marginTop: 8,
  },
  ctaButton: {
    width: '100%',
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.accentPurple,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: COLORS.accentPurple,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  ctaButtonText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
